const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      set: (value) =>
        value
          ? value.charAt(0).toUpperCase() + value.slice(1)
          : value,
    },

    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Invalid email format'],
    },

    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
    },

    type: {
      type: String,
      enum: ['Renter', 'Owner', 'Admin'],
      required: true,
    },

    granted: {
      type: String,
      enum: ['granted', 'ungranted'],
      default: 'ungranted',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('user', userSchema);