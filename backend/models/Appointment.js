const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
  applicationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Application',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: {
    type: String,
    required: [true, 'Appointment date is required']
  },
  timeSlot: {
    type: String,
    required: [true, 'Time slot is required']
  },
  center: {
    type: String,
    default: 'Passport Seva Kendra - Central'
  },
  status: {
    type: String,
    enum: ['booked', 'completed', 'cancelled'],
    default: 'booked'
  }
}, {
  timestamps: true
});

// Prevent double-booking same slot
appointmentSchema.index({ date: 1, timeSlot: 1, center: 1 }, { unique: true });

module.exports = mongoose.model('Appointment', appointmentSchema);
