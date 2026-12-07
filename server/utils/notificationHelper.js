const Notification = require('../models/Notification');
const { emitToUser } = require('./socketManager');

const createNotification = async ({ recipient, title, message, type = 'system', link = '' }) => {
  if (!recipient) return null;
  try {
    const notification = await Notification.create({
      recipient,
      title,
      message,
      type,
      link,
    });
    emitToUser(recipient, 'notification:new', notification);
    return notification;
  } catch (error) {
    console.error('Notification creation error:', error.message);
    return null;
  }
};

module.exports = {
  createNotification,
};
