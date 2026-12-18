
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

const User = require('../models/UserSchema');
const Property = require('../models/PropertySchema');
const Booking = require('../models/BookingSchema');

// =====================================
// REGISTER CONTROLLER
// =====================================

const registerController = async (req, res) => {
  try {
    const { name, email, password, type } = req.body;

    if (!name || !email || !password || !type) {
      return res.status(400).json({
        success: false,
        message: 'All fields must be filled in',
      });
    }

    if (!['Renter', 'Owner'].includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid account type',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email is already registered',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      ...req.body,
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      granted: type === 'Owner' ? 'ungranted' : 'granted',
    });

    await newUser.save();

    return res.status(201).json({
      success: true,
      message: 'Registration successful',
    });

  } catch (error) {
    console.error('Register Error:', error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// =====================================
// LOGIN CONTROLLER
// =====================================

const loginController = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Wrong email or password',
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET not yet configured');
    }

    const token = jwt.sign(
      {
        id: user._id,
        type: user.type,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: '1d',
      }
    );

    const userData = user.toObject();
    delete userData.password;

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: userData,
    });

  } catch (error) {
    console.error('Login Error:', error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// =====================================
// GET PROFILE CONTROLLER
// =====================================

const getProfileController = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        success: false,
        message: 'Please log in first',
      });
    }

    const user = await User.findById(req.user.id)
      .select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Profile successfully retrieved',
      data: user,
    });

  } catch (error) {
    console.error('Get Profile Error:', error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// =====================================
// CHANGE PASSWORD CONTROLLER
// =====================================

const changePasswordController = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        success: false,
        message: 'Please log in first',
      });
    }

    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Both the old password and the new password must be entered.',
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'The new password must be at least 6 characters long.',
      });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const isMatch = await bcrypt.compare(
      currentPassword,
      user.password
    );

    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Old password does not match',
      });
    }

    user.password = await bcrypt.hash(newPassword, 10);

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Password successfully updated',
    });

  } catch (error) {
    console.error('Change Password Error:', error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// =====================================
// FORGOT PASSWORD CONTROLLER
// =====================================

const forgotPasswordController = async (req, res) => {
  try {
    const { email, newPassword } = req.body;

    if (!email || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'The new email and password must be filled in.',
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long',
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    user.password = await bcrypt.hash(newPassword, 10);

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Password successfully updated',
    });

  } catch (error) {
    console.error('Forgot Password Error:', error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// =====================================
// GET ALL PROPERTIES CONTROLLER
// =====================================

const getAllPropertiesController = async (req, res) => {
  try {
    const properties = await Property.find()
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      total: properties.length,
      data: properties,
    });

  } catch (error) {
    console.error('Get All Properties Error:', error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// =====================================
// BOOKING HANDLE CONTROLLER
// =====================================

const bookingHandleController = async (req, res) => {
  try {
    const { propertyId } = req.params;

    const {
      userName,
      phone,
      bookingDetails,
    } = req.body;

    if (!req.user || !req.user.id) {
      return res.status(401).json({
        success: false,
        message: 'Please log in first',
      });
    }

    if (!mongoose.isValidObjectId(propertyId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid property ID',
      });
    }

    if (!userName || !phone || !bookingDetails) {
      return res.status(400).json({
        success: false,
        message: 'Booking data is incomplete',
      });
    }

    const {
      nik,
      email,
      birthPlace,
      birthDate,
      domicileAddress,
      maritalStatus,
      occupation,
      bookingPurpose,
      notes,
    } = bookingDetails;

    if (
      !nik ||
      !email ||
      !birthPlace ||
      !birthDate ||
      !domicileAddress ||
      !maritalStatus ||
      !occupation ||
      !bookingPurpose
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please complete all booking details',
      });
    }

    if (!/^\d{16}$/.test(String(nik))) {
      return res.status(400).json({
        success: false,
        message: 'The NIK must consist of 16 digits.',
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email format',
      });
    }

    const normalizedPhone = String(phone).replace(/[\s-]/g, '');

    if (!/^\+?\d{9,15}$/.test(normalizedPhone)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid phone number',
      });
    }

    const allowedMaritalStatus = [
      'Not married yet',
      'Married',
      'Others',
    ];

    if (!allowedMaritalStatus.includes(maritalStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Marital status is invalid',
      });
    }

    const allowedPurposes = [
      'Residence',
      'Investment',
      'Place of Business',
      'Others',
    ];

    if (!allowedPurposes.includes(bookingPurpose)) {
      return res.status(400).json({
        success: false,
        message: 'Booking purpose is invalid',
      });
    }

    const parsedBirthDate = new Date(birthDate);

    if (
      Number.isNaN(parsedBirthDate.getTime()) ||
      parsedBirthDate >= new Date()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date of birth',
      });
    }

    const property = await Property.findById(propertyId);

    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found',
      });
    }

    if (property.isAvailable !== 'Available') {
      return res.status(400).json({
        success: false,
        message: 'The property is no longer available',
      });
    }

    // Mencegah Owner booking properti sendiri
    if (property.ownerId.toString() === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot book a property yourself',
      });
    }

    const existingBooking = await Booking.findOne({
      propertId: property._id,
      userID: req.user.id,
      bookingStatus: {
        $in: ['pending', 'booked'],
      },
    });

    if (existingBooking) {
      return res.status(409).json({
        success: false,
        message: 'You already have an active booking for this property',
      });
    }

    const newBooking = await Booking.create({
      propertId: property._id,
      ownerID: property.ownerId,
      userID: req.user.id,
      userName: userName.trim(),
      phone: phone.trim(),

      bookingDetails: {
        nik: String(nik).trim(),
        email: email.trim().toLowerCase(),
        birthPlace: birthPlace.trim(),
        birthDate: parsedBirthDate,
        domicileAddress: domicileAddress.trim(),
        maritalStatus,
        occupation: occupation.trim(),
        bookingPurpose,
        notes: notes?.trim() || '',
      },

      bookingStatus: 'pending',
    });

    const savedBooking = await Booking.findById(newBooking._id)
      .select('+bookingDetails.nik');

    console.log('BOOKING SAVED:', {
      bookingId: savedBooking._id,
      hasBookingDetails: Boolean(savedBooking.bookingDetails),
      detailFields: savedBooking.bookingDetails
        ? Object.keys(savedBooking.bookingDetails.toObject
          ? savedBooking.bookingDetails.toObject()
          : savedBooking.bookingDetails)
        : [],
    });

    return res.status(201).json({
      success: true,
      message: 'Booking request successfully submitted',
      data: savedBooking,
    });

  } catch (error) {
    console.error('Booking Handle Error:', error);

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

// GET ALL BOOKINGS CONTROLLER
const getAllBookingsController = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        success: false,
        message: 'Please log in first',
      });
    }

    const bookings = await Booking.find({
      userID: req.user.id,
    })
      .select('+bookingDetails.nik')
      .populate({
        path: 'propertId',
        select: 'propertyType propertyAdType propertyAddress propertyAmt pricePeriod propertyImage additionalInfo ownerName ownerContact isAvailable',
      })
      .populate({
        path: 'ownerID',
        select: 'name email',
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      total: bookings.length,
      data: bookings,
    });

  } catch (error) {
    console.error('Get All Bookings Error:', error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// EXPORT CONTROLLERS
module.exports = {
  registerController,
  loginController,
  getProfileController,
  changePasswordController,
  forgotPasswordController,
  getAllPropertiesController,
  bookingHandleController,
  getAllBookingsController,
};