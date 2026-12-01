const express = require('express');
const {
  scheduleInterview,
  getRecruiterInterviews,
  getStudentInterviews,
  updateInterview,
} = require('../controllers/interviewController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.post('/', authorizeRoles('recruiter'), scheduleInterview);
router.get('/recruiter', authorizeRoles('recruiter'), getRecruiterInterviews);
router.get('/student', authorizeRoles('student'), getStudentInterviews);
router.patch('/:id', authorizeRoles('recruiter'), updateInterview);

module.exports = router;
