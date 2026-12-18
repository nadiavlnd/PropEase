const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    propertId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'propertyschema',
      required: true,
    },

    ownerID: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'user',
      required: true,
    },

    userID: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'user',
      required: true,
    },

    userName: {
      type: String,
      required: true,
      trim: true,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
    },

    bookingDetails: {
      nik: {
        type: String,
        required: true,
        trim: true,
      },

      email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true,
      },

      birthPlace: {
        type: String,
        required: true,
        trim: true,
      },

      birthDate: {
        type: Date,
        required: true,
      },

      domicileAddress: {
        type: String,
        required: true,
        trim: true,
      },

      maritalStatus: {
        type: String,
        required: true,
      },

      occupation: {
        type: String,
        required: true,
        trim: true,
      },

      bookingPurpose: {
        type: String,
        required: true,
      },

      notes: {
        type: String,
        default: '',
        trim: true,
      },
    },

    bookingStatus: {
      type: String,
      enum: [
        'pending',
        'booked',
        'rejected',
        'cancelled',
      ],
      default: 'pending',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model(
  'bookingschema',
  bookingSchema
);