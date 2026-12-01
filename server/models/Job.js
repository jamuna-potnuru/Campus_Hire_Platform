const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema(
  {
    recruiter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      maxlength: [140, 'Job title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Job description is required'],
      trim: true,
      maxlength: [4000, 'Job description cannot exceed 4000 characters'],
    },
    skills: {
      type: [String],
      default: [],
    },
    location: {
      type: String,
      required: [true, 'Job location is required'],
      trim: true,
      maxlength: [120, 'Location cannot exceed 120 characters'],
    },
    jobType: {
      type: String,
      enum: ['Full-time', 'Internship', 'Internship + PPO'],
      default: 'Full-time',
    },
    salary: {
      type: String,
      required: [true, 'Compensation/salary is required'],
      trim: true,
      maxlength: [80, 'Salary cannot exceed 80 characters'],
    },
    minCgpa: {
      type: Number,
      required: [true, 'Minimum CGPA is required'],
      min: [0, 'Minimum CGPA cannot be negative'],
      max: [10, 'Minimum CGPA cannot exceed 10'],
      default: 0,
    },
    eligibleBranches: {
      type: [String],
      default: [],
    },
    eligibleGraduationYears: {
      type: [Number],
      default: [],
    },
    maxBacklogs: {
      type: Number,
      min: [0, 'Max backlogs cannot be negative'],
      default: 0,
    },
    openings: {
      type: Number,
      min: [1, 'Openings must be at least 1'],
      default: 1,
    },
    deadline: {
      type: Date,
      required: [true, 'Application deadline is required'],
    },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

jobSchema.index({ approvalStatus: 1, isActive: 1, createdAt: -1 });
jobSchema.index({ recruiter: 1, createdAt: -1 });
jobSchema.index({ company: 1 });

module.exports = mongoose.model('Job', jobSchema);
