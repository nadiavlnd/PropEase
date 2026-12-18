const express = require('express');
const router = express.Router();

// MIDDLEWARE
const authMiddleware = require('../middlewares/authMiddleware');
const authorizeRoles = require('../middlewares/roleMiddleware');
const upload = require('../middlewares/uploadMiddleware');

// OWNER CONTROLLERS
const ownerController = require('../controllers/ownerController');

const {
  postPropertyController,
  getOwnerPropertiesController,
  updatePropertyController,
  updatePropertyStatusController,
  deletePropertyController,
  getOwnerBookingsController,
  handleBookingStatusController,
} = ownerController;

const requiredControllers = {
  postPropertyController,
  getOwnerPropertiesController,
  updatePropertyController,
  updatePropertyStatusController,
  deletePropertyController,
  getOwnerBookingsController,
  handleBookingStatusController,
};

Object.entries(requiredControllers).forEach(([name, controller]) => {
  if (typeof controller !== 'function') {
    throw new Error(
      `Owner Controller Error: ${name} not declared or not exported from ownerController.js`
    );
  }
});

// AUTHENTICATION & AUTHORIZATION
router.use(authMiddleware, authorizeRoles('Owner'));

// PROPERTY MANAGEMENT
router.post(
  '/postproperty',
  upload.array('propertyImage', 5),
  postPropertyController
);

router.get(
  '/getallproperties',
  getOwnerPropertiesController
);

router.patch(
  '/updateproperty/:id',
  updatePropertyController
);

router.patch(
  '/updatestatus/:id',
  updatePropertyStatusController
);

router.delete(
  '/deleteproperty/:id',
  deletePropertyController
);

// BOOKING MANAGEMENT
router.get(
  '/getallbookings',
  getOwnerBookingsController
);

// Approve or Reject booking
router.post(
  '/handlebookingstatus',
  handleBookingStatusController
);

module.exports = router;