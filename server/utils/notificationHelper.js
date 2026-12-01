const Notification = require('../models/Notification');

const createNotification = async ({ recipient, title, message, type = 'system', link = '' }) => {
  if (!recipient) return null;
  try {
    return await Notification.create({
      recipient,
      title,
      message,
      type,
      link,
    });
  } catch (error) {
    console.error('Notification creation error:', error.message);
    return null;
  }
};

module.exports = {
  createNotification,
};
