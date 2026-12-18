const express = require('express');
const router = express.Router();

// MIDDLEWARE
const authMiddleware = require('../middlewares/authMiddleware');
const authorizeRoles = require('../middlewares/roleMiddleware');

// CONTROLLERS
const userController = require('../controllers/userController');

const {
  registerController,
  loginController,
  getProfileController,
  changePasswordController,
  forgotPasswordController,
  getAllPropertiesController,
  bookingHandleController,
  getAllBookingsController,
} = userController;

console.log('CHECK USER CONTROLLERS:', {
  registerController: typeof registerController,
  loginController: typeof loginController,
  getProfileController: typeof getProfileController,
  changePasswordController: typeof changePasswordController,
  forgotPasswordController: typeof forgotPasswordController,
  getAllPropertiesController: typeof getAllPropertiesController,
  bookingHandleController: typeof bookingHandleController,
  getAllBookingsController: typeof getAllBookingsController,
});

// AUTHENTICATION
router.post('/register', registerController);
router.post('/login', loginController);
router.post('/forgotpassword', forgotPasswordController);

// USER PROFILE
router.get(
  '/profile',
  authMiddleware,
  getProfileController
);

router.patch(
  '/change-password',
  authMiddleware,
  changePasswordController
);

// PROPERTY LISTING
router.get(
  '/getallproperties',
  getAllPropertiesController
);

// RENTER BOOKING
router.post(
  '/bookinghandle/:propertyId',
  authMiddleware,
  authorizeRoles('Renter'),
  bookingHandleController
);

router.get(
  '/getallbookings',
  authMiddleware,
  authorizeRoles('Renter'),
  getAllBookingsController
);

module.exports = router;