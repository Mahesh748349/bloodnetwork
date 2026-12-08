const { createHash } = require('crypto');
const mongoose = require('mongoose');
const User = require('../models/User');
const Organization = require('../models/Organization');
const DonorProfile = require('../models/DonorProfile');
const BloodInventory = require('../models/BloodInventory');
const BloodRequest = require('../models/BloodRequest');
const DonorResponse = require('../models/DonorResponse');
const DonorQuestionnaire = require('../models/DonorQuestionnaire');
const DonationEvent = require('../models/DonationEvent');
const DonorDeferral = require('../models/DonorDeferral');
const Notification = require('../models/Notification');
const DonationCamp = require('../models/DonationCamp');
const AuditLog = require('../models/AuditLog');
const { ensureDefaultRules } = require('../services/deferralService');
const { evaluateAndAwardBadges } = require('../services/badgeService');

const demoUri = 'mongodb://127.0.0.1:27017/lifeflow_demo';
const password = 'LifeFlowDemo123!';
const center = [77.5946, 12.9716];
const now = Date.now();
const day = (offset) => new Date(now + offset * 86_400_000);
const point = (coordinates) => ({ type: 'Point', coordinates });

// Stable IDs let the demo be seeded again without duplicating or replacing records.
async function seedRecord(Model, key, values) {
  const id = createHash('sha256').update(`lifeflow-demo/${Model.modelName}/${key}`).digest('hex').slice(0, 24);
  const existing = await Model.findById(id);
  if (existing) return existing;

  try {
    return await Model.create({ _id: id, ...values });
  } catch (error) {
    if (error.code === 11000) {
      const concurrentRecord = await Model.findById(id);
      if (concurrentRecord) return concurrentRecord;
    }
    throw error;
  }
}

function seedUser(role, alias, name, organizationId) {
  return seedRecord(User, alias, {
    name, email: `${alias}@example.com`, password, role, organizationId,
  });
}

function seedOrganization(key, name, organizationType, coordinates, approvedBy) {
  return seedRecord(Organization, key, {
    name, organizationType, registrationIdentifier: `DEMO-${key.toUpperCase()}`,
    address: { city: 'Bengaluru', state: 'Karnataka', formattedAddress: `${name}, Bengaluru` },
    location: point(coordinates),
    contactInformation: { email: `${key}.org@example.com` },
    status: approvedBy ? 'active' : 'pending_approval',
    approvedBy,
    approvedAt: approvedBy ? day(0) : undefined,
  });
}

async function seedDonors(adminId) {
  // Latitude offsets put the donors at clear intervals from Central Bangalore.
  const donors = [
    { alias: 'donor.near', name: 'Demo Donor Near', group: 'O+', km: 3, donated: -90 },
    { alias: 'donor.mid', name: 'Demo Donor Mid', group: 'O+', km: 12 },
    { alias: 'donor.far', name: 'Demo Donor Far', group: 'O+', km: 32 },
    { alias: 'donor.outer', name: 'Demo Donor Outer', group: 'O+', km: 68 },
    { alias: 'donor.outside', name: 'Demo Donor Outside', group: 'O+', km: 110 },
    { alias: 'donor.compatible', name: 'Demo Donor Compatible', group: 'O-', km: 7 },
    { alias: 'donor.unavailable', name: 'Demo Donor Unavailable', group: 'O+', km: 2, status: 'unavailable' },
    { alias: 'donor.deferred', name: 'Demo Donor Deferred', group: 'O+', km: 4, status: 'temporarily_deferred', donated: -10 },
    { alias: 'donor.pending', name: 'Demo Donor Pending Review', group: 'A+', km: 6, status: 'unavailable', pending: true },
    { alias: 'donor.a', name: 'Demo Donor A Positive', group: 'A+', km: 9 },
  ];

  const seeded = {};
  for (const { alias, name, group, km, status = 'available', donated, pending } of donors) {
    const user = await seedUser('donor', alias, name);
    const profile = await seedRecord(DonorProfile, alias, {
      user: user._id,
      bloodGroup: group,
      location: point([center[0], center[1] + km / 111.32]),
      address: { city: 'Bengaluru', state: 'Karnataka', formattedAddress: 'Synthetic Bengaluru location' },
      availabilityStatus: status === 'available',
      currentDeferralStatus: status,
      currentDeferralUntil: status === 'temporarily_deferred' ? day(46) : null,
      verificationStatus: pending ? 'pending' : 'verified',
      verifiedBy: pending ? undefined : adminId,
      verifiedAt: pending ? undefined : day(-100),
      totalDonationsCompleted: donated ? 1 : 0,
      lastDonationDate: donated ? day(donated) : undefined,
    });
    seeded[alias] = { user, profile };
  }
  return seeded;
}

async function seedInventory(organization, addedBy, batches) {
  for (const [label, bloodGroup, componentType, units, status = 'available', expiry = 25] of batches) {
    const batchId = `${organization.registrationIdentifier}-${label}`;
    await seedRecord(BloodInventory, batchId, {
      organizationId: organization._id, addedBy, batchId, bloodGroup, componentType, status,
      unitsAvailable: status === 'reserved' ? 0 : units,
      unitsReserved: status === 'reserved' ? units : 0,
      collectedDate: day(expiry < 0 ? -39 : -1),
      expiryDate: day(expiry),
      storageLocation: 'Demo cold storage',
      notes: 'Synthetic inventory for the LifeFlow demo.',
    });
  }
}

function seedRequest(key, organization, requester, fields) {
  return seedRecord(BloodRequest, key, {
    requester: requester._id,
    organizationId: organization._id,
    hospital: { name: organization.name, address: organization.address.formattedAddress, location: organization.location },
    requiredBy: day(21),
    description: 'Fictional training request for the LifeFlow demo.',
    ...fields,
  });
}

async function seedDemo() {
  await mongoose.connect(demoUri);
  await Promise.all(mongoose.modelNames().map((name) => mongoose.model(name).init()));
  if (process.argv.includes('--reset')) {
    const collections = await mongoose.connection.db.listCollections({ type: 'collection' }, { nameOnly: true }).toArray();
    for (const { name } of collections) {
      await mongoose.connection.db.collection(name).deleteMany({});
    }
  }
  await ensureDefaultRules();

  const admin = await seedUser('admin', 'admin', 'Demo Admin');
  const platformAdmin = await seedUser('platform_admin', 'platform.admin', 'Demo Platform Admin');
  const central = await seedOrganization('central', 'LifeFlow Central Demo Hospital', 'hospital', center, platformAdmin._id);
  const east = await seedOrganization('east', 'LifeFlow East Demo Hospital', 'hospital', [77.6514, 12.9592], platformAdmin._id);
  const bank = await seedOrganization('bank', 'LifeFlow Demo Blood Bank', 'blood_bank', [77.5739, 12.9625], platformAdmin._id);
  await seedOrganization('pending', 'LifeFlow Demo Clinic (Pending)', 'clinic', [77.627, 12.925]);

  const requester = await seedUser('requester', 'requester', 'Demo Requester', central._id);
  const hospitalAdmin = await seedUser('hospital_admin', 'hospital.admin', 'Demo Hospital Admin', central._id);
  const hospitalStaff = await seedUser('hospital_staff', 'hospital.staff', 'Demo Hospital Staff', east._id);
  await seedUser('hospital_staff', 'bloodbank.staff', 'Demo Central Blood Bank Staff', central._id);
  const donors = await seedDonors(admin._id);
  const near = donors['donor.near'];
  const deferred = donors['donor.deferred'];

  await seedInventory(central, hospitalAdmin._id, [
    ['OP-LOCAL', 'O+', 'whole_blood', 2],
    ['OP-HOLD', 'O+', 'whole_blood', 4, 'reserved'],
    ['OP-EXPIRED', 'O+', 'whole_blood', 3, 'expired', -4],
    ['AP-LOCAL', 'A+', 'whole_blood', 12],
    ['AN-RBC', 'A-', 'red_blood_cells', 7],
    ['BP-PLT', 'B+', 'platelets', 6, 'available', 3],
    ['BN-PLS', 'B-', 'plasma', 4, 'available', 120],
    ['ABP-CRYO', 'AB+', 'cryoprecipitate', 8, 'available', 120],
    ['ABN-DISCARD', 'AB-', 'red_blood_cells', 0, 'discarded'],
    ['ON-LOCAL', 'O-', 'whole_blood', 5],
  ]);
  await seedInventory(east, hospitalStaff._id, [
    ['OP-EAST', 'O+', 'whole_blood', 9], ['AP-EAST', 'A+', 'whole_blood', 2],
    ['ABN-EAST', 'AB-', 'red_blood_cells', 4],
  ]);
  await seedInventory(bank, platformAdmin._id, [
    ['ON-BANK', 'O-', 'red_blood_cells', 8], ['BN-BANK', 'B-', 'plasma', 10, 'available', 120],
  ]);

  const radiusRequest = await seedRequest('radius', central, requester, {
    patientName: 'Demo Radius Case', bloodGroup: 'O+', unitsRequested: 5, urgency: 'high',
    matchedDonorsCount: 2, contactedDonorsCount: 1, status: 'donors_contacted',
  });
  await seedRequest('stock-shortfall-review', central, requester, {
    patientName: 'Demo Internal O+ Shortfall', bloodGroup: 'O+', unitsRequested: 5, urgency: 'high',
    status: 'pending_review',
  });
  await seedRequest('stock-internal-review', central, requester, {
    patientName: 'Demo Internal A+ Stock', bloodGroup: 'A+', unitsRequested: 3,
    status: 'pending_review',
  });
  const questionnaireRequest = await seedRequest('questionnaire-ready', central, requester, {
    patientName: 'Demo Questionnaire Case', bloodGroup: 'O+', unitsRequested: 1,
    status: 'awaiting_responses', contactedDonorsCount: 1, acceptedDonorsCount: 1,
  });
  await seedRequest('east', east, hospitalStaff, {
    patientName: 'Demo East Case', bloodGroup: 'A+', unitsRequested: 3,
  });
  const fulfilled = await seedRequest('fulfilled', central, requester, {
    patientName: 'Demo Fulfilled Case', bloodGroup: 'O+', unitsRequested: 1, urgency: 'low',
    matchedDonorsCount: 1, contactedDonorsCount: 1, acceptedDonorsCount: 1,
    status: 'fulfilled', requiredBy: day(-89), fulfilledAt: day(-90),
    createdAt: day(-91), closureNotes: 'Fictional case completed.',
  });

  for (const [key, request, responseStatus] of [['invite', radiusRequest, 'contacted'], ['past', fulfilled, 'accepted']]) {
    await seedRecord(DonorResponse, key, {
      bloodRequest: request._id, donor: near.user._id, donorProfile: near.profile._id,
      responseStatus, respondedAt: responseStatus === 'accepted' ? day(-90) : undefined,
    });
  }
  await seedRecord(Notification, 'invite', {
    recipient: near.user._id, bloodRequest: radiusRequest._id, title: 'Demo donor invitation',
    message: 'LifeFlow Central Demo Hospital invited you to respond to Demo Radius Case.',
    type: 'contact_invite', channel: 'in_app',
  });
  await seedRecord(DonorResponse, 'questionnaire-ready', {
    bloodRequest: questionnaireRequest._id, donor: near.user._id, donorProfile: near.profile._id,
    responseStatus: 'accepted', respondedAt: day(0),
  });
  await seedRecord(DonorQuestionnaire, 'radius-screening', {
    donorId: near.user._id, bloodRequestId: radiusRequest._id,
    consentToScreening: true, screeningResult: 'pending',
  });

  for (const [key, donor, date, organization, recordedBy, bloodRequestId] of [
    ['historical', near, -90, central, requester._id, fulfilled._id],
    ['recent', deferred, -10, east, hospitalStaff._id, undefined],
  ]) {
    const event = await seedRecord(DonationEvent, key, {
      eventId: `DEMO-${key.toUpperCase()}`, donorId: donor.user._id, donorProfileId: donor.profile._id,
      organizationId: organization._id, bloodRequestId, donationDate: day(date), status: 'verified',
      recordedBy, verifiedBy: recordedBy, verifiedAt: day(date),
      deferralRuleVersion: '1.0.0', deferralUntil: day(date + 56),
    });
    await seedRecord(DonorDeferral, key, {
      donorId: donor.user._id, donorProfileId: donor.profile._id, organizationId: organization._id,
      sourceDonationEventId: event._id, authorizedBy: recordedBy, ruleVersion: '1.0.0',
      startDate: day(date), endDate: day(date + 56), status: date + 56 > 0 ? 'active' : 'expired',
      reasonDescription: 'Synthetic post-donation record.',
    });
  }
  await evaluateAndAwardBadges(near.user._id);
  await evaluateAndAwardBadges(deferred.user._id);
  await evaluateAndAwardBadges(donors['donor.compatible'].user._id);

  for (const [key, organization, days, createdBy] of [
    ['central', central, 14, hospitalAdmin._id], ['bank', bank, 28, platformAdmin._id],
    ['workflow', central, 42, hospitalAdmin._id],
  ]) {
    await seedRecord(DonationCamp, key, {
      organizationId: organization._id, campName: key === 'workflow' ? 'LifeFlow Community Demo Camp' : `${organization.name} Camp`,
      location: { address: organization.address.formattedAddress, city: 'Bengaluru', coordinates: organization.location },
      scheduledDate: day(days), endDate: new Date(day(days).getTime() + 4 * 3_600_000),
      organizerContact: organization.contactInformation.email, createdBy,
    });
  }
  await seedRecord(AuditLog, 'radius-created', {
    actor: requester._id, action: 'CREATE_BLOOD_REQUEST', recordModel: 'BloodRequest',
    recordId: radiusRequest._id, details: { bloodGroup: 'O+', units: 5, synthetic: true },
  });

  console.log('Seeded lifeflow_demo. Start npm run demo:server and npm run demo:client, then open http://localhost:5174.');
}

seedDemo()
  .catch((error) => {
    console.error('[Demo seed]', error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
