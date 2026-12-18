const mongoose = require('mongoose');

const User = require('../models/UserSchema');
const Property = require('../models/PropertySchema');
const Booking = require('../models/BookingSchema');

// GET ALL USERS
const getAllUsersController = async (req, res) => {
  try {
    const users = await User.find()
      .select('-password')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      total: users.length,
      data: users,
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// APPROVE / UNAPPROVE OWNER
const handleStatusController = async (req, res) => {
  try {
    const { userid, status } = req.body;

    if (!mongoose.isValidObjectId(userid)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID',
      });
    }

    if (!['granted', 'ungranted'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Approval status is invalid',
      });
    }

    const user = await User.findOne({
      _id: userid,
      type: 'Owner',
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Owner account not found',
      });
    }

    user.granted = status;
    await user.save();

    return res.status(200).json({
      success: true,
      message:
        status === 'granted'
          ? 'Owner account has been successfully approved'
          : 'Owner approval has been successfully revoked',
      data: {
        id: user._id,
        name: user.name,
        granted: user.granted,
      },
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// GET ALL PROPERTIES
const getAdminPropertiesController = async (req, res) => {
  try {
    const properties = await Property.find()
      .populate('ownerId', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      total: properties.length,
      data: properties,
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// GET ALL BOOKINGS
const getAdminBookingsController = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate('propertId')
      .populate('ownerID', 'name email')
      .populate('userID', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      total: bookings.length,
      data: bookings,
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ADMIN DASHBOARD STATISTICS
const getAdminDashboardController = async (req, res) => {
  try {
    const [
      totalUsers,
      totalRenters,
      totalOwners,
      approvedOwners,
      pendingOwners,
      totalProperties,
      availableProperties,
      bookedProperties,
      soldProperties,
      totalBookings,
      pendingBookings,
      confirmedBookings,
      rejectedBookings,
    ] = await Promise.all([

      // Users
      User.countDocuments(),

      User.countDocuments({
        type: 'Renter',
      }),

      User.countDocuments({
        type: 'Owner',
      }),

      User.countDocuments({
        type: 'Owner',
        granted: 'granted',
      }),

      User.countDocuments({
        type: 'Owner',
        granted: 'ungranted',
      }),

      // Properties
      Property.countDocuments(),

      Property.countDocuments({
        isAvailable: 'Available',
      }),

      Property.countDocuments({
        isAvailable: 'Booked',
      }),

      Property.countDocuments({
        isAvailable: 'Sold',
      }),

      // Bookings
      Booking.countDocuments(),

      Booking.countDocuments({
        bookingStatus: 'pending',
      }),

      Booking.countDocuments({
        bookingStatus: 'booked',
      }),

      Booking.countDocuments({
        bookingStatus: 'rejected',
      }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          renters: totalRenters,
          owners: totalOwners,
          approvedOwners,
          pendingOwners,
        },

        properties: {
          total: totalProperties,
          available: availableProperties,
          booked: bookedProperties,
          sold: soldProperties,
        },

        bookings: {
          total: totalBookings,
          pending: pendingBookings,
          confirmed: confirmedBookings,
          rejected: rejectedBookings,
        },
      },
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// EXPORT CONTROLLERS
module.exports = {
  getAllUsersController,
  handleStatusController,
  getAdminPropertiesController,
  getAdminBookingsController,
  getAdminDashboardController,
};