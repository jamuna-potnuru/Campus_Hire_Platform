const mongoose = require('mongoose');

const studentProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [20, 'Phone number cannot exceed 20 characters'],
      default: '',
    },
    college: {
      type: String,
      trim: true,
      maxlength: [140, 'College name cannot exceed 140 characters'],
      default: '',
    },
    branch: {
      type: String,
      trim: true,
      maxlength: [80, 'Branch cannot exceed 80 characters'],
      default: '',
    },
    graduationYear: {
      type: Number,
      min: [2020, 'Graduation year must be 2020 or later'],
      max: [2035, 'Graduation year cannot exceed 2035'],
    },
    cgpa: {
      type: Number,
      min: [0, 'CGPA cannot be negative'],
      max: [10, 'CGPA cannot exceed 10'],
    },
    activeBacklogs: {
      type: Number,
      min: [0, 'Active backlogs cannot be negative'],
      max: [50, 'Active backlogs value is invalid'],
      default: 0,
    },
    skills: {
      type: [String],
      default: [],
    },
    resumeUrl: {
      type: String,
      default: '',
    },
    resumeOriginalName: {
      type: String,
      default: '',
    },
    resumeUpdatedAt: {
      type: Date,
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [600, 'Bio cannot exceed 600 characters'],
      default: '',
    },
    linkedinUrl: {
      type: String,
      trim: true,
      default: '',
    },
    githubUrl: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

studentProfileSchema.index({ branch: 1, graduationYear: 1, cgpa: -1 });

module.exports = mongoose.model('StudentProfile', studentProfileSchema);
