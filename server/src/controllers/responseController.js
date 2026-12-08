const DonorResponse = require('../models/DonorResponse');
const BloodRequest = require('../models/BloodRequest');
const DonorProfile = require('../models/DonorProfile');
const User = require('../models/User');
const { COMPATIBILITY_MATRIX } = require('../services/matchingService');
const { assertRequestAccess, donorVisibleRequestStatuses } = require('../services/organizationService');
const { sendNotification } = require('../services/notificationService');
const { evaluateDonorEligibility } = require('../services/deferralService');

/**
 * @route   POST /api/requests/:id/responses
 * @desc    Donor responds to a blood request (accept, decline, unavailable)
 * @access  Private (Donor)
 */
const respondToRequest = async (req, res, next) => {
  try {
    const { responseStatus, donorNotes = '' } = req.body;
    const bloodRequestId = req.params.id;

    const validStatuses = ['accepted', 'declined', 'unavailable'];
    if (!validStatuses.includes(responseStatus)) {
      return res.status(400).json({
        success: false,
        message: `responseStatus must be one of: ${validStatuses.join(', ')}`,
      });
    }

    const bloodRequest = await BloodRequest.findById(bloodRequestId);
    if (!bloodRequest) {
      return res.status(404).json({
        success: false,
        message: 'Blood request not found',
      });
    }

    if (!donorVisibleRequestStatuses.includes(bloodRequest.status) || bloodRequest.requiredBy <= new Date()) {
      return res.status(400).json({
        success: false,
        message: 'This request is closed or its deadline has passed.',
      });
    }

    const donorProfile = await DonorProfile.findOne({ user: req.user.id });
    // If accepting, enforce active deferral check
    if (responseStatus === 'accepted') {
      const eligibility = await evaluateDonorEligibility(req.user.id);
      if (!eligibility.eligible) {
        return res.status(403).json({
          success: false,
          message: `Cannot accept donation request: You are currently deferred (${eligibility.status}).`,
          eligibility,
        });
      }
      if (!COMPATIBILITY_MATRIX[bloodRequest.bloodGroup]?.includes(donorProfile?.bloodGroup)) {
        return res.status(400).json({ success: false, message: 'Your blood group does not match this request.' });
      }
    }

    // Upsert or update existing response
    let donorResponse = await DonorResponse.findOne({
      bloodRequest: bloodRequestId,
      donor: req.user.id,
    });

    const previousStatus = donorResponse ? donorResponse.responseStatus : 'not_contacted';

    if (donorResponse) {
      donorResponse.responseStatus = responseStatus;
      donorResponse.donorNotes = donorNotes;
      donorResponse.respondedAt = new Date();
      await donorResponse.save();
    } else {
      donorResponse = await DonorResponse.create({
        bloodRequest: bloodRequestId,
        donor: req.user.id,
        donorProfile: donorProfile ? donorProfile._id : null,
        responseStatus,
        donorNotes,
        respondedAt: new Date(),
      });
    }

    // Update accepted donors counter on BloodRequest
    if (responseStatus === 'accepted' && previousStatus !== 'accepted') {
      bloodRequest.acceptedDonorsCount += 1;
      // If was 'donors_contacted', bump to 'awaiting_responses' or 'coordination_in_progress'
      if (bloodRequest.status === 'open' || bloodRequest.status === 'donors_contacted') {
        bloodRequest.status = 'awaiting_responses';
      }
      await bloodRequest.save();

      // Notify the blood bank team handling the request.
      if (bloodRequest.organizationId) {
        const staff = await User.find({
          organizationId: bloodRequest.organizationId, role: 'hospital_staff', status: 'active',
        }).select('_id').lean();
        await Promise.all(staff.map((member) => sendNotification({
          recipientId: member._id,
          bloodRequestId: bloodRequest._id,
          title: `Donor Accepted Request: ${bloodRequest.bloodGroup}`,
          message: `A donor accepted a request for ${bloodRequest.hospital.name}. Open the request in the blood bank queue to coordinate.`,
          type: 'donor_accepted',
          channel: 'in_app',
        })));
      }
    } else if (responseStatus !== 'accepted' && previousStatus === 'accepted') {
      bloodRequest.acceptedDonorsCount = Math.max(0, bloodRequest.acceptedDonorsCount - 1);
      await bloodRequest.save();
    }

    return res.status(200).json({
      success: true,
      message: `Your response '${responseStatus}' has been recorded`,
      response: donorResponse,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/requests/:id/responses
 * @desc    Get all donor responses for a blood request
 * @access  Private (Requester, Admin)
 */
const getRequestResponses = async (req, res, next) => {
  try {
    const bloodRequest = await BloodRequest.findById(req.params.id);
    if (!bloodRequest) {
      return res.status(404).json({
        success: false,
        message: 'Blood request not found',
      });
    }

    assertRequestAccess(req.user, bloodRequest);

    const responses = await DonorResponse.find({ bloodRequest: req.params.id })
      .populate('donor', 'name email phone status')
      .populate('donorProfile', 'bloodGroup availabilityStatus verificationStatus address contactPreferences')
      .sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      count: responses.length,
      responses,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/responses/me
 * @desc    Get all responses submitted by the logged in donor
 * @access  Private (Donor)
 */
const getMyResponses = async (req, res, next) => {
  try {
    const responses = await DonorResponse.find({ donor: req.user.id })
      .populate({
        path: 'bloodRequest',
        select: '-patientName -description -closureNotes',
        populate: { path: 'requester', select: 'name' },
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: responses.length,
      responses,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  respondToRequest,
  getRequestResponses,
  getMyResponses,
};
