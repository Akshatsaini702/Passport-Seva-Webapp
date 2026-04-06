const mongoose = require('mongoose');

const statusHistorySchema = new mongoose.Schema({
  status: {
    type: String,
    enum: ['draft', 'submitted', 'processing', 'approved', 'rejected'],
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  remarks: {
    type: String,
    default: ''
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, { _id: false });

const applicationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  applicationId: {
    type: String,
    unique: true
  },
  applicationType: {
    type: String,
    enum: ['fresh', 'reissue'],
    default: 'fresh'
  },
  serviceType: {
    type: String,
    enum: ['normal', 'tatkal'],
    default: 'normal'
  },
  currentStep: {
    type: Number,
    default: 1,
    min: 1,
    max: 5
  },
  personalInfo: {
    firstName: { type: String, default: '' },
    lastName: { type: String, default: '' },
    dateOfBirth: { type: String, default: '' },
    gender: { type: String, enum: ['', 'male', 'female', 'other'], default: '' },
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
    placeOfBirth: { type: String, default: '' },
    maritalStatus: { type: String, enum: ['', 'single', 'married', 'divorced', 'widowed'], default: '' }
  },
  addressInfo: {
    presentAddress: {
      line1: { type: String, default: '' },
      line2: { type: String, default: '' },
      city: { type: String, default: '' },
      state: { type: String, default: '' },
      pincode: { type: String, default: '' }
    },
    permanentAddress: {
      line1: { type: String, default: '' },
      line2: { type: String, default: '' },
      city: { type: String, default: '' },
      state: { type: String, default: '' },
      pincode: { type: String, default: '' }
    },
    sameAsPresent: { type: Boolean, default: false }
  },
  familyInfo: {
    fatherName: { type: String, default: '' },
    motherName: { type: String, default: '' },
    spouseName: { type: String, default: '' },
    emergencyContactName: { type: String, default: '' },
    emergencyContactPhone: { type: String, default: '' },
    emergencyContactRelation: { type: String, default: '' }
  },
  status: {
    type: String,
    enum: ['draft', 'submitted', 'processing', 'approved', 'rejected'],
    default: 'draft'
  },
  statusHistory: [statusHistorySchema],
  adminRemarks: {
    type: String,
    default: ''
  },
  lastSavedAt: {
    type: Date,
    default: Date.now
  },
  submittedAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Generate application ID before saving
applicationSchema.pre('save', function(next) {
  if (!this.applicationId) {
    const prefix = this.applicationType === 'fresh' ? 'FR' : 'RI';
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    this.applicationId = `PS-${prefix}-${timestamp}-${random}`;
  }
  // Add initial status history entry if empty
  if (this.statusHistory.length === 0) {
    this.statusHistory.push({
      status: this.status,
      timestamp: new Date(),
      remarks: 'Application created'
    });
  }
  next();
});

module.exports = mongoose.model('Application', applicationSchema);
