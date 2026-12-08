const express = require('express');
const router = express.Router();
const {
  recordDonation,
  verifyDonation,
  getDonationById,
  getOrganizationDonations,
  getMyDonations,
} = require('../controllers/donationController');
const { authenticate, authorize, requireActiveOrganization } = require('../middleware/auth');

// Protected for hospital staff, requester, or admin
router.post(
  '/',
  authenticate,
  authorize('hospital_staff'), requireActiveOrganization,
  recordDonation
);

router.get(
  '/',
  authenticate,
  authorize('hospital_staff', 'hospital_admin', 'admin', 'platform_admin'),
  getOrganizationDonations
);

router.get(
  '/my',
  authenticate,
  authorize('donor'),
  getMyDonations
);

router.get(
  '/:id',
  authenticate,
  getDonationById
);

router.patch(
  '/:id/verify',
  authenticate,
  authorize('hospital_staff'), requireActiveOrganization,
  verifyDonation
);

module.exports = router;

