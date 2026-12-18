const express = require('express');
const router = express.Router();

const authMiddleware = require('../middlewares/authMiddleware');
const authorizeRoles = require('../middlewares/roleMiddleware');

const {
  getAllUsersController,
  handleStatusController,
  getAdminPropertiesController,
  getAdminBookingsController,
  getAdminDashboardController,
} = require('../controllers/adminController');

// ADMIN AUTHORIZATION
router.use(
  authMiddleware,
  authorizeRoles('Admin')
);

// DASHBOARD
router.get(
  '/dashboard',
  getAdminDashboardController
);

// USER MANAGEMENT
router.get(
  '/getallusers',
  getAllUsersController
);

router.post(
  '/handlestatus',
  handleStatusController
);

// PROPERTY MANAGEMENT
router.get(
  '/getallproperties',
  getAdminPropertiesController
);

// BOOKING MANAGEMENT
router.get(
  '/getallbookings',
  getAdminBookingsController
);

module.exports = router;