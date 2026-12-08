const express = require('express');
const router = express.Router();
const {
  createOrganization,
  getMyOrganization,
  updateMyOrganization,
  getOrganizationById,
  listMembers,
  inviteMember,
} = require('../controllers/organizationController');
const { authenticate, authorize, requireActiveOrganization } = require('../middleware/auth');

router.post(
  '/',
  authenticate,
  authorize('requester', 'admin', 'platform_admin'),
  createOrganization
);
router.get('/me', authenticate, getMyOrganization);
router.get('/me/members', authenticate, authorize('hospital_admin'), requireActiveOrganization, listMembers);
router.post('/me/invitations', authenticate, authorize('hospital_admin'), requireActiveOrganization, inviteMember);
router.patch(
  '/me',
  authenticate,
  authorize('hospital_admin', 'admin', 'platform_admin'),
  updateMyOrganization
);
router.get('/:id', authenticate, getOrganizationById);

module.exports = router;

