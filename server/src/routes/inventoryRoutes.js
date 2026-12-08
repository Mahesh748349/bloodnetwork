const express = require('express');
const router = express.Router();
const {
  addInventory,
  getOrganizationInventory,
  updateInventoryEntry,
  getLowStockAlerts,
  checkInventoryForRequest,
  getNetworkInventorySummary,
} = require('../controllers/inventoryController');
const { authenticate, authorize, requireActiveOrganization } = require('../middleware/auth');

const STAFF_ROLES = ['hospital_staff', 'hospital_admin', 'admin', 'platform_admin', 'requester'];
router.post('/', authenticate, authorize('hospital_staff'), requireActiveOrganization, addInventory);
router.get('/', authenticate, authorize(...STAFF_ROLES), getOrganizationInventory);
router.patch('/:id', authenticate, authorize('hospital_admin'), requireActiveOrganization, updateInventoryEntry);
router.get('/network-summary', authenticate, authorize('admin', 'platform_admin'), getNetworkInventorySummary);
router.get('/low-stock', authenticate, authorize(...STAFF_ROLES), getLowStockAlerts);
router.post('/check-request', authenticate, authorize('hospital_staff'), requireActiveOrganization, checkInventoryForRequest);

module.exports = router;

