const express = require('express');
const router = express.Router();
const BloodRequest = require('../models/BloodRequest');
const {
  createRequest,
  getRequests,
  getRequestById,
  updateRequestStatus,
  cancelRequest,
  contactMatchedDonors,
  getMatchedDonorsForRequest,
  sosEmergencyBroadcast,
  escalateRequest,
} = require('../controllers/requestController');
const {
  respondToRequest,
  getRequestResponses,
} = require('../controllers/responseController');
const { revalidateMatches } = require('../controllers/deferralController');
const { authenticate, authorize, requireActiveOrganization } = require('../middleware/auth');
const { donorVisibleRequestStatuses } = require('../services/organizationService');
const staff = [authenticate, authorize('hospital_staff'), requireActiveOrganization];

// Anonymous public emergency requests feed (No login required)
router.get('/public-feed', async (req, res, next) => {
  try {
    const { bloodGroup, urgency } = req.query;
    const query = {
      status: { $in: donorVisibleRequestStatuses },
      requiredBy: { $gte: new Date() },
    };
    if (bloodGroup) query.bloodGroup = bloodGroup;
    if (urgency) query.urgency = urgency;

    const requests = await BloodRequest.find(query)
      .select('bloodGroup unitsRequested urgency hospital.name hospital.address requiredBy status createdAt isSosBroadcast escalationLevel')
      .sort({ urgency: -1, createdAt: -1 })
      .limit(20);

    return res.json({ success: true, count: requests.length, requests });
  } catch (error) {
    next(error);
  }
});

// Blood requests
router.post('/', authenticate, authorize('requester'), requireActiveOrganization, createRequest);
router.get('/', authenticate, getRequests);
router.get('/:id', authenticate, getRequestById);
router.patch('/:id/status', ...staff, updateRequestStatus);
router.post('/:id/cancel', ...staff, cancelRequest);

// Contact matched donors for a request
router.post('/:id/contact', ...staff, contactMatchedDonors);
router.get('/:id/matched-donors', ...staff, getMatchedDonorsForRequest);
router.post('/:id/revalidate-matches', ...staff, revalidateMatches);

// SOS emergency broadcast & auto-escalation
router.post('/:id/sos-broadcast', ...staff, sosEmergencyBroadcast);
router.post('/:id/escalate', ...staff, escalateRequest);

// Donor responses for a request
router.post('/:id/responses', authenticate, authorize('donor'), respondToRequest);
router.get('/:id/responses', ...staff, getRequestResponses);

module.exports = router;
