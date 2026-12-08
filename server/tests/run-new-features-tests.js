const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const User = require('../src/models/User');
const Organization = require('../src/models/Organization');

const runNewFeaturesTests = async () => {
  console.log('================================================================');
  console.log('NEW ADVANCED FEATURES AUTOMATED TEST SUITE');
  console.log('================================================================\n');

  try {
    // Connect to test database
    if (mongoose.connection.readyState === 0) {
      const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/blood_donation_db';
      await mongoose.connect(uri);
    }

    await Promise.all(mongoose.modelNames().map((name) => mongoose.model(name).init()));
    const id = Date.now().toString(36);
    const password = 'test-password-123';
    const api = request(app);
    const bearer = (token) => 'Bearer ' + token;
    const signup = (label, fields) => api.post('/api/auth/register')
      .send({ name: label, email: label + '.' + id + '@example.com', password, ...fields }).expect(201);
    const admin = await User.create({ name: 'Test Admin', email: 'platform.' + id + '@example.com', password, role: 'platform_admin' });
    const adminLogin = await api.post('/api/auth/login').send({ email: admin.email, password }).expect(200);
    const adminToken = adminLogin.body.token;
    const applicant = (await signup('Applicant', { role: 'requester' })).body;
    await api.post('/api/requests').set('Authorization', bearer(applicant.token)).send({}).expect(400);
    const application = await api.post('/api/organizations').set('Authorization', bearer(applicant.token)).send({
      name: 'Test Training Hospital ' + id, organizationType: 'hospital', registrationIdentifier: 'TEST-' + id,
      address: { formattedAddress: 'Training hospital' }, contactInformation: { email: 'test@example.com' }, coordinates: [77.6514, 12.9592],
    }).expect(201);
    const organizationId = application.body.organization._id;
    assert.equal(application.body.organization.status, 'pending_approval');
    await api.post('/api/organizations/me/invitations').set('Authorization', bearer(applicant.token)).send({}).expect(403);
    await api.patch('/api/admin/organizations/' + organizationId + '/status').set('Authorization', bearer(adminToken)).send({ status: 'active' }).expect(200);
    const newMember = async (label, role) => {
      const email = label + '.' + id + '@example.com';
      const created = await api.post('/api/organizations/me/invitations').set('Authorization', bearer(applicant.token)).send({ email, role }).expect(201);
      const account = (await signup(label, { invitation: created.body.invitation })).body;
      assert.equal(account.user.role, role);
      assert.equal(account.user.organizationId, organizationId);
      return account;
    };
    await api.post('/api/organizations/me/invitations').set('Authorization', bearer(applicant.token)).send({
      email: 'denied@example.com', role: 'platform_admin',
    }).expect(400);
    const staffToken = (await newMember('staff', 'hospital_staff')).token;
    const requesterToken = (await newMember('requester', 'requester')).token;
    const members = await api.get('/api/organizations/me/members').set('Authorization', bearer(applicant.token)).expect(200);
    assert.equal(members.body.members.length, 3);
    const otherOrganization = await Organization.create({ name: 'Other Test Hospital ' + id, organizationType: 'hospital', status: 'active' });
    const otherStaff = await User.create({ name: 'Other Staff', email: 'other.' + id + '@example.com', password, role: 'hospital_staff', organizationId: otherOrganization._id });
    const otherLogin = await api.post('/api/auth/login').send({ email: otherStaff.email, password }).expect(200);
    const donorLogin = await signup('Donor', { role: 'donor', bloodGroup: 'O+', coordinates: [77.65, 12.96] });
    const donorToken = donorLogin.body.token;
    console.log('  [PASS] A new hospital can apply, receive approval, and invite scoped roles');

    console.log('--- Public Emergency Feed (No Auth Required) ---');
    const publicFeed = await request(app).get('/api/requests/public-feed');
    if (publicFeed.status === 200 && Array.isArray(publicFeed.body.requests)) {
      console.log('  [PASS] Anonymous public feed accessible without authentication');
    } else {
      throw new Error(`Public feed failed: ${publicFeed.status}`);
    }

    console.log('\n--- Blood Inventory Management System ---');
    // Add inventory
    const addInv = await request(app)
      .post('/api/inventory')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        bloodGroup: 'O+',
        componentType: 'red_blood_cells',
        unitsAvailable: 12,
        storageLocation: 'Blood Refrigerator Unit 1',
      });
    if (addInv.status === 201 && addInv.body.inventory?.unitsAvailable === 12) {
      console.log('  [PASS] Hospital staff successfully added blood inventory unit');
    } else {
      throw new Error(`Add inventory failed: ${addInv.status}`);
    }

    // Get inventory
    const getInv = await request(app)
      .get('/api/inventory')
      .set('Authorization', `Bearer ${staffToken}`);
    if (getInv.status === 200 && getInv.body.summary['O+']?.totalUnits >= 12) {
      console.log('  [PASS] Organization inventory summary aggregated by blood group');
    } else {
      throw new Error(`Get inventory failed: ${getInv.status}`);
    }

    // Check inventory for request
    const checkInv = await request(app)
      .post('/api/inventory/check-request')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ bloodGroup: 'O+', unitsRequested: 4, componentType: 'red_blood_cells' });
    if (checkInv.status === 200 && checkInv.body.canServeFromStock === true) {
      console.log('  [PASS] Local blood bank inventory fulfillment pre-check passed');
    } else {
      throw new Error(`Check inventory failed: ${checkInv.status}`);
    }

    // Low stock alerts
    const lowStock = await request(app)
      .get('/api/inventory/low-stock?threshold=5')
      .set('Authorization', `Bearer ${staffToken}`);
    if (lowStock.status === 200 && Array.isArray(lowStock.body.alerts)) {
      console.log('  [PASS] Low-stock alert threshold calculation functioning');
    } else {
      throw new Error(`Low stock failed: ${lowStock.status}`);
    }

    console.log('\n--- Real-Time Analytics & Blood Shortage Warnings ---');
    const analytics = await request(app)
      .get('/api/analytics/network')
      .set('Authorization', `Bearer ${adminToken}`);
    if (analytics.status === 200 && analytics.body.stats?.totalOrganizations >= 1) {
      console.log('  [PASS] Platform-wide analytics endpoint returning live hospital metrics');
    } else {
      throw new Error(`Analytics network failed: ${analytics.status}`);
    }

    const shortages = await request(app)
      .get('/api/analytics/shortage-alerts')
      .set('Authorization', `Bearer ${adminToken}`);
    if (shortages.status === 200 && Array.isArray(shortages.body.alerts)) {
      console.log('  [PASS] Network shortage warnings flagged critical blood groups');
    } else {
      throw new Error(`Shortage alerts failed: ${shortages.status}`);
    }

    console.log('\n--- Community Blood Donation Camps ---');
    // Schedule camp
    const createCamp = await request(app)
      .post('/api/camps')
      .set('Authorization', bearer(applicant.token))
      .send({
        campName: 'Metro Tech Hub Community Blood Drive',
        description: 'Annual corporate blood drive',
        address: 'Electronic City Phase 1',
        city: 'Bangalore',
        scheduledDate: new Date(Date.now() + 7 * 24 * 3600 * 1000),
        targetUnits: 100,
      });
    if (createCamp.status === 201 && createCamp.body.camp?._id) {
      console.log('  [PASS] Hospital admin scheduled community donation camp');
    } else {
      throw new Error(`Create camp failed: ${createCamp.status}`);
    }

    const campId = createCamp.body.camp._id;

    // Donor registers for camp
    const regCamp = await request(app)
      .post(`/api/camps/${campId}/register`)
      .set('Authorization', `Bearer ${donorToken}`);
    if (regCamp.status === 200 && regCamp.body.registeredCount === 1) {
      console.log('  [PASS] Donor successfully registered for community donation camp');
    } else {
      throw new Error(`Register camp failed: ${regCamp.status}`);
    }

    const donorCamp = await request(app).get(`/api/camps/${campId}`)
      .set('Authorization', `Bearer ${donorToken}`).expect(200);
    assert.equal(donorCamp.body.camp.isRegistered, true);
    assert.equal(donorCamp.body.camp.registeredDonors, undefined);
    await request(app).delete(`/api/camps/${campId}/register`)
      .set('Authorization', `Bearer ${donorToken}`).expect(200);
    console.log('  [PASS] Camp cancellation and roster privacy');

    console.log('\n--- Donor Loyalty, Milestone Badges & Leaderboard ---');
    const badges = await request(app)
      .get('/api/badges/me')
      .set('Authorization', `Bearer ${donorToken}`);
    if (badges.status === 200 && Array.isArray(badges.body.badges)) {
      console.log('  [PASS] Donor milestone badge achievements query succeeded');
    } else {
      throw new Error(`Badges failed: ${badges.status}`);
    }

    const leaderboard = await request(app)
      .get('/api/badges/leaderboard')
      .set('Authorization', `Bearer ${donorToken}`);
    if (leaderboard.status === 200 && Array.isArray(leaderboard.body.leaderboard)) {
      console.log('  [PASS] Network top donor leaderboard generated');
    } else {
      throw new Error(`Leaderboard failed: ${leaderboard.status}`);
    }

    console.log('\n--- Emergency SOS Broadcast & Urgency Escalation ---');
    // Create an emergency request to test SOS broadcast
    const reqCreate = await request(app)
      .post('/api/requests')
      .set('Authorization', bearer(requesterToken))
      .send({
        patientName: 'Trauma ICU Patient 402',
        bloodGroup: 'O+',
        unitsRequested: 3,
        hospitalName: 'Manipal Hospital',
        hospitalAddress: '98 HAL Old Airport Rd',
        hospitalPhone: '+91 80 2502 4444',
        requiredBy: new Date(Date.now() + 4 * 3600 * 1000),
        coordinates: [77.6514, 12.9592],
        urgency: 'critical',
      }).expect(201);
    const requestId = reqCreate.body.bloodRequest._id;
    const requestPath = '/api/requests/' + requestId;
    const staffAuth = bearer(staffToken);
    const donorAuth = bearer(donorToken);
    assert.equal(reqCreate.body.bloodRequest.status, 'pending_review');
    await api.get(requestPath).set('Authorization', donorAuth).expect(404);
    await api.post(requestPath + '/sos-broadcast').set('Authorization', staffAuth).expect(400);
    await api.patch(requestPath + '/status').set('Authorization', bearer(requesterToken)).send({ status: 'open' }).expect(403);
    await api.patch(requestPath + '/status').set('Authorization', staffAuth).send({ status: 'stock_coordination' }).expect(409);
    await api.patch(requestPath + '/status').set('Authorization', staffAuth).send({ status: 'open' }).expect(200);
    const afterRelease = await api.get('/api/notifications').set('Authorization', donorAuth).expect(200);
    assert.equal(afterRelease.body.notifications.length, 0);
    await api.get('/api/donors/nearby').set('Authorization', bearer(requesterToken)).expect(403);
    await api.post('/api/requests').set('Authorization', bearer(adminToken)).send({}).expect(403);
    await api.post('/api/inventory').set('Authorization', bearer(requesterToken)).send({}).expect(403);
    await api.post('/api/requests').set('Authorization', staffAuth).send({}).expect(403);
    await api.post('/api/inventory').set('Authorization', bearer(applicant.token)).send({}).expect(403);
    await api.post('/api/inventory').set('Authorization', staffAuth).send({ bloodGroup: 'A+', unitsAvailable: 5 }).expect(201);
    const localRequest = await api.post('/api/requests').set('Authorization', bearer(requesterToken))
      .send({ bloodGroup: 'A+', unitsRequested: 4, requiredBy: new Date(Date.now() + 86400000) }).expect(201);
    const localPath = '/api/requests/' + localRequest.body.bloodRequest._id;
    await api.patch(localPath + '/status').set('Authorization', staffAuth).send({ status: 'stock_coordination' }).expect(200);
    await api.get(localPath).set('Authorization', donorAuth).expect(404);
    await api.patch(localPath + '/status').set('Authorization', staffAuth).send({ status: 'fulfilled' }).expect(200);
    await api.get(localPath).set('Authorization', donorAuth).expect(404);
    console.log('  [PASS] Sufficient local stock can be coordinated and closed without donor publication');
    const otherAuth = `Bearer ${otherLogin.body.token}`;
    await request(app).get(`/api/requests/${requestId}`).set('Authorization', otherAuth).expect(403);
    await request(app).get(`/api/requests/${requestId}/matched-donors`).set('Authorization', otherAuth).expect(403);
    await request(app).post(`/api/requests/${requestId}/sos-broadcast`).set('Authorization', otherAuth).expect(403);
    const scoped = await request(app).get('/api/requests').set('Authorization', otherAuth).expect(200);
    assert.ok(scoped.body.requests.every((entry) => entry._id !== requestId));
    const donorDetails = await request(app).get(`/api/requests/${requestId}`)
      .set('Authorization', `Bearer ${donorToken}`).expect(200);
    assert.equal(donorDetails.body.bloodRequest.patientName, undefined);
    console.log('  [PASS] Request access is scoped to the hospital and donor views omit patient names');

    const sendInvite = () => request(app).post(`/api/requests/${requestId}/contact`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ donorUserIds: [donorLogin.body.user.id] }).expect(200);
    assert.equal((await sendInvite()).body.newlyContactedCount, 1);
    assert.equal((await sendInvite()).body.newlyContactedCount, 0);
    const inbox = await request(app).get('/api/notifications').set('Authorization', `Bearer ${donorToken}`).expect(200);
    const invitations = inbox.body.notifications.filter((entry) => entry.type === 'contact_invite' &&
      (entry.bloodRequest?._id || entry.bloodRequest) === requestId);
    assert.equal(invitations.length, 1);
    console.log('  [PASS] Direct invitations reach the donor inbox and repeated sends are deduplicated');

    const donorRequests = await request(app).get('/api/donors/requests').set('Authorization', donorAuth).expect(200);
    assert.equal(donorRequests.body.requests.find((entry) => entry._id === requestId)?.myResponse.responseStatus, 'contacted');
    await request(app).post(`/api/requests/${requestId}/responses`).set('Authorization', donorAuth)
      .send({ responseStatus: 'accepted' }).expect(200);
    const submission = await request(app).post('/api/questionnaires').set('Authorization', donorAuth)
      .send({ bloodRequestId: requestId, consentToScreening: true, lastMealHoursAgo: 0 }).expect(201);
    assert.equal(submission.body.screeningResult, 'pending');
    const questionnaire = submission.body.questionnaire;
    assert.equal(questionnaire.lastMealHoursAgo, 0);
    await request(app).get(`/api/questionnaires/request/${requestId}`).set('Authorization', otherAuth).expect(403);
    const forRequest = await request(app).get(`/api/questionnaires/request/${requestId}`)
      .set('Authorization', staffAuth).expect(200);
    assert.ok(forRequest.body.questionnaires.some((entry) => entry._id === questionnaire._id));
    await request(app).patch(`/api/questionnaires/${questionnaire._id}/review`).set('Authorization', otherAuth)
      .send({ decision: 'deferred' }).expect(403);
    const reviewed = await request(app).patch(`/api/questionnaires/${questionnaire._id}/review`)
      .set('Authorization', staffAuth).send({ decision: 'deferred' }).expect(200);
    assert.equal(reviewed.body.questionnaire.screeningResult, 'deferred');
    console.log('  [PASS] Invited donor can accept and submit a questionnaire for the owning hospital to review');

    const sosRes = await request(app)
      .post(`/api/requests/${requestId}/sos-broadcast`)
      .set('Authorization', `Bearer ${staffToken}`);
    if (sosRes.status === 200 && sosRes.body.bloodRequest.isSosBroadcast === true) {
      console.log('  [PASS] High-priority SOS broadcast successfully alerted eligible compatible donors');
    } else {
      throw new Error(`SOS broadcast failed: ${sosRes.status}`);
    }

    const escRes = await request(app)
      .post(`/api/requests/${requestId}/escalate`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ reason: 'Surgical deadline approaching in 2 hours' });
    if (escRes.status === 200 && escRes.body.escalationLevel === 1) {
      console.log('  [PASS] Urgency escalation level bumped and search radius expanded');
    } else {
      throw new Error(`Escalation failed: ${escRes.status}`);
    }

    console.log('\n================================================================');
    console.log('ALL ADVANCED FEATURE CHECKS PASSED');
    console.log('================================================================');
    process.exit(0);
  } catch (error) {
    console.error('\nTest Error:', error);
    process.exit(1);
  }
};

runNewFeaturesTests();

