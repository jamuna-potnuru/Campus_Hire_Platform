const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: [140, 'Notification title cannot exceed 140 characters'],
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: [600, 'Notification message cannot exceed 600 characters'],
    },
    type: {
      type: String,
      enum: ['application', 'status_update', 'interview', 'job_approval', 'system'],
      default: 'system',
    },
    link: {
      type: String,
      default: '',
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
