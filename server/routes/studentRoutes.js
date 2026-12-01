const express = require('express');
const {
  getProfile,
  updateProfile,
  uploadStudentResume,
  downloadOwnResume,
  getStudentDashboard,
} = require('../controllers/studentController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { uploadResume } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect, authorizeRoles('student'));

router.get('/dashboard', getStudentDashboard);
router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.post('/resume', uploadResume.single('resume'), uploadStudentResume);
router.get('/resume/download', downloadOwnResume);

module.exports = router;
