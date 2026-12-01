const express = require('express');
const { register, login, getMe } = require('../controllers/authController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);

router.get('/verify/student', protect, authorizeRoles('student'), (req, res) => {
  res.json({ success: true, message: 'Student access verified', role: req.user.role });
});

router.get('/verify/recruiter', protect, authorizeRoles('recruiter'), (req, res) => {
  res.json({ success: true, message: 'Recruiter access verified', role: req.user.role });
});

router.get('/verify/admin', protect, authorizeRoles('admin'), (req, res) => {
  res.json({ success: true, message: 'Admin access verified', role: req.user.role });
});

module.exports = router;
