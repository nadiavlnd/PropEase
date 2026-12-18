
const mongoose = require('mongoose');

const Property = require('../models/PropertySchema');
const Booking = require('../models/BookingSchema');
const User = require('../models/UserSchema');

// =====================================
// CONSTANTS
// =====================================

const ALLOWED_PROPERTY_TYPES = ['Residential', 'Commercial'];
const ALLOWED_AD_TYPES = ['Rent', 'Sale'];
const ALLOWED_PRICE_PERIODS = ['Daily', 'Monthly', 'Yearly'];
const ALLOWED_PROPERTY_STATUSES = ['Available', 'Booked', 'Sold'];
const ALLOWED_BOOKING_STATUSES = ['pending', 'booked', 'rejected'];

// =====================================
// NORMALIZE PRICE PERIOD
// =====================================

const normalizePricePeriod = (period) => {
  if (!period) return null;

  const normalized = String(period).trim().toLowerCase();

  const periods = {
    daily: 'Daily',
    monthly: 'Monthly',
    yearly: 'Yearly',
  };

  return periods[normalized] || null;
};

// =====================================
// CHECK OWNER APPROVAL
// =====================================

const checkOwnerApproval = async (ownerId) => {
  const owner = await User.findById(ownerId);

  if (!owner || owner.type !== 'Owner') {
    return {
      valid: false,
      message: 'Owner account not found',
    };
  }

  if (owner.granted !== 'granted') {
    return {
      valid: false,
      message: 'Owner account has not been approved by the Admin',
    };
  }

  return {
    valid: true,
    owner,
  };
};

// =====================================
// ADD PROPERTY
// =====================================

const postPropertyController = async (req, res) => {
  try {
    const approval = await checkOwnerApproval(req.user.id);

    if (!approval.valid) {
      return res.status(403).json({
        success: false,
        message: approval.message,
      });
    }

    const {
      propertyType,
      propertyAdType,
      propertyAddress,
      ownerContact,
      propertyAmt,
      pricePeriod,
      additionalInfo,
    } = req.body;

    if (
      !propertyType ||
      !propertyAdType ||
      !propertyAddress ||
      !ownerContact ||
      propertyAmt === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: 'Property data is incomplete',
      });
    }

    if (!ALLOWED_PROPERTY_TYPES.includes(propertyType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid property type',
      });
    }

    if (!ALLOWED_AD_TYPES.includes(propertyAdType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid ad type',
      });
    }

    const amount = Number(propertyAmt);

    if (!Number.isFinite(amount) || amount < 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid property price',
      });
    }

    let normalizedPeriod = null;

    if (propertyAdType === 'Rent') {
      normalizedPeriod = normalizePricePeriod(pricePeriod);

      if (!normalizedPeriod) {
        return res.status(400).json({
          success: false,
          message: 'A rental price period must be selected.',
        });
      }
    }

    const images = req.files
      ? req.files.map((file) => `/uploads/${file.filename}`)
      : [];

    const newProperty = await Property.create({
      ownerId: req.user.id,
      ownerName: approval.owner.name,
      propertyType,
      propertyAdType,
      propertyAddress: propertyAddress.trim(),
      ownerContact: ownerContact.trim(),
      propertyAmt: amount,
      pricePeriod: normalizedPeriod,
      propertyImage: images,
      additionalInfo: additionalInfo || '',
      isAvailable: 'Available',
    });

    return res.status(201).json({
      success: true,
      message: 'Property successfully added',
      data: newProperty,
    });

  } catch (error) {
    console.error('Add Property Error:', error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// =====================================
// GET OWNER PROPERTIES
// =====================================

const getOwnerPropertiesController = async (req, res) => {
  try {
    const properties = await Property.find({
      ownerId: req.user.id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      total: properties.length,
      data: properties,
    });

  } catch (error) {
    console.error('Get Owner Properties Error:', error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// =====================================
// UPDATE PROPERTY
// =====================================

const updatePropertyController = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid property ID',
      });
    }

    const property = await Property.findOne({
      _id: id,
      ownerId: req.user.id,
    });

    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found or does not belong to you',
      });
    }

    const allowedFields = [
      'propertyType',
      'propertyAdType',
      'propertyAddress',
      'ownerContact',
      'propertyAmt',
      'pricePeriod',
      'additionalInfo',
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        property[field] = req.body[field];
      }
    });

    if (!ALLOWED_PROPERTY_TYPES.includes(property.propertyType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid property type',
      });
    }

    if (!ALLOWED_AD_TYPES.includes(property.propertyAdType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid ad type',
      });
    }

    if (!property.propertyAddress?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Property address is required',
      });
    }

    if (!property.ownerContact?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Owner contact information must be provided',
      });
    }

    property.propertyAddress = property.propertyAddress.trim();
    property.ownerContact = property.ownerContact.trim();

    const amount = Number(property.propertyAmt);

    if (!Number.isFinite(amount) || amount < 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid property price',
      });
    }

    property.propertyAmt = amount;

    if (property.propertyAdType === 'Sale') {
      property.pricePeriod = null;
    } else {
      const normalizedPeriod = normalizePricePeriod(
        property.pricePeriod
      );

      if (!normalizedPeriod) {
        return res.status(400).json({
          success: false,
          message: 'Invalid rental price period',
        });
      }

      property.pricePeriod = normalizedPeriod;
    }

    await property.save();

    return res.status(200).json({
      success: true,
      message: 'Property successfully updated',
      data: property,
    });

  } catch (error) {
    console.error('Update Property Error:', error);

    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// =====================================
// UPDATE PROPERTY STATUS
// =====================================

const updatePropertyStatusController = async (req, res) => {
  try {
    const { id } = req.params;
    const { isAvailable } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid property ID',
      });
    }

    if (!ALLOWED_PROPERTY_STATUSES.includes(isAvailable)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid property status',
      });
    }

    const property = await Property.findOneAndUpdate(
      {
        _id: id,
        ownerId: req.user.id,
      },
      {
        isAvailable,
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found or does not belong to you',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Property status successfully updated',
      data: property,
    });

  } catch (error) {
    console.error('Update Property Status Error:', error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// =====================================
// DELETE PROPERTY
// =====================================

const deletePropertyController = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid property ID',
      });
    }

    const property = await Property.findOne({
      _id: id,
      ownerId: req.user.id,
    });

    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found or does not belong to you',
      });
    }

    const activeBooking = await Booking.findOne({
      propertId: property._id,
      bookingStatus: 'booked',
    });

    if (activeBooking) {
      return res.status(400).json({
        success: false,
        message: 'Properties that have been booked cannot be deleted',
      });
    }

    await Booking.deleteMany({
      propertId: property._id,
      bookingStatus: {
        $in: ['pending', 'rejected', 'cancelled'],
      },
    });

    await property.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Property successfully deleted',
    });

  } catch (error) {
    console.error('Delete Property Error:', error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// =====================================
// GET OWNER BOOKINGS CONTROLLER
// =====================================

const getOwnerBookingsController = async (req, res) => {
  try {
    const bookings = await Booking.find({
      ownerID: req.user.id,
    })
      .select(
        'propertId ownerID userID userName phone bookingDetails bookingStatus createdAt updatedAt'
      )
      .populate('propertId')
      .populate('userID', 'name email')
      .sort({ createdAt: -1 })
      .lean();

    console.log(
      'OWNER BOOKINGS:',
      JSON.stringify(bookings, null, 2)
    );

    return res.status(200).json({
      success: true,
      total: bookings.length,
      data: bookings,
    });

  } catch (error) {
    console.error('Get Owner Bookings Error:', error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// =====================================
// HANDLE BOOKING STATUS
// =====================================

const handleBookingStatusController = async (req, res) => {
  try {
    const { bookingId, status } = req.body;

    if (!mongoose.isValidObjectId(bookingId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking ID',
      });
    }

    if (!ALLOWED_BOOKING_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking status',
      });
    }

    const booking = await Booking.findOne({
      _id: bookingId,
      ownerID: req.user.id,
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found',
      });
    }

    if (booking.bookingStatus === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cancelled bookings cannot be changed',
      });
    }

    const property = await Property.findOne({
      _id: booking.propertId,
      ownerId: req.user.id,
    });

    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found',
      });
    }

    if (status === 'booked') {
      const otherBooking = await Booking.findOne({
        propertId: property._id,
        bookingStatus: 'booked',
        _id: {
          $ne: booking._id,
        },
      });

      if (otherBooking) {
        return res.status(409).json({
          success: false,
          message: 'The property already has an approved booking',
        });
      }

      if (
        property.isAvailable !== 'Available' &&
        property.isAvailable !== 'Booked'
      ) {
        return res.status(409).json({
          success: false,
          message: 'The property is no longer available',
        });
      }
    }

    booking.bookingStatus = status;
    await booking.save();

    const confirmedBooking = await Booking.exists({
      propertId: property._id,
      bookingStatus: 'booked',
    });

    if (property.isAvailable !== 'Sold') {
      property.isAvailable = confirmedBooking
        ? 'Booked'
        : 'Available';

      await property.save();
    }

    return res.status(200).json({
      success: true,
      message: `Booking status successfully changed to ${status}`,
      data: booking,
    });

  } catch (error) {
    console.error('Handle Booking Status Error:', error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// =====================================
// EXPORT CONTROLLERS
// =====================================

module.exports = {
  postPropertyController,
  getOwnerPropertiesController,
  updatePropertyController,
  updatePropertyStatusController,
  deletePropertyController,
  getOwnerBookingsController,
  handleBookingStatusController,
};
