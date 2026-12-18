const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'user',
      required: true,
    },

    propertyType: {
      type: String,
      required: [true, 'Property type is required'],
      trim: true,
    },

    propertyAdType: {
      type: String,
      enum: ['Rent', 'Sale'],
      required: true,
    },

    propertyAddress: {
      type: String,
      required: [true, 'Address is required'],
      trim: true,
    },

    ownerContact: {
      type: String,
      required: [true, 'Owner contact information must be provided'],
      trim: true,
    },

    propertyAmt: {
      type: Number,
      default: 0,
    },

    // Pricing period for rental properties
    pricePeriod: {
      type: String,
      enum: ['Daily', 'Monthly', 'Yearly'],
      default: 'Monthly',
    },

    propertyImage: {
      type: [String],
      default: [],
    },

    additionalInfo: {
      type: String,
      default: '',
      trim: true,
    },

    ownerName: {
      type: String,
      default: '',
    },

    isAvailable: {
      type: String,
      enum: ['Available', 'Booked', 'Sold'],
      default: 'Available',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('propertyschema', propertySchema);