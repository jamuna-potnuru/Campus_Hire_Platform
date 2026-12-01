const mongoose = require('mongoose');

const interviewSchema = new mongoose.Schema(
  {
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
      unique: true,
    },
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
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
    round: {
      type: String,
      trim: true,
      default: 'Technical Interview',
      maxlength: [80, 'Round name cannot exceed 80 characters'],
    },
    scheduledDate: {
      type: Date,
      required: [true, 'Interview date is required'],
    },
    scheduledTime: {
      type: String,
      required: [true, 'Interview time is required'],
      trim: true,
      maxlength: [40, 'Interview time cannot exceed 40 characters'],
    },
    mode: {
      type: String,
      enum: ['Online', 'On-Campus', 'Phone'],
      required: [true, 'Interview mode is required'],
      default: 'Online',
    },
    meetingDetails: {
      type: String,
      required: [true, 'Meeting link or venue details are required'],
      trim: true,
      maxlength: [400, 'Meeting details cannot exceed 400 characters'],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [800, 'Notes cannot exceed 800 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: ['Scheduled', 'Rescheduled', 'Completed', 'Cancelled'],
      default: 'Scheduled',
    },
  },
  {
    timestamps: true,
  }
);

interviewSchema.index({ student: 1, scheduledDate: 1 });
interviewSchema.index({ recruiter: 1, scheduledDate: 1 });

module.exports = mongoose.model('Interview', interviewSchema);
