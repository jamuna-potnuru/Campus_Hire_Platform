const express = require('express');
const {
  applyForJob,
  getMyApplications,
  getApplicantsForJob,
  updateApplicationStatus,
  downloadApplicantResume,
} = require('../controllers/applicationController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.post('/', authorizeRoles('student'), applyForJob);
router.get('/mine', authorizeRoles('student'), getMyApplications);
router.get('/job/:jobId', authorizeRoles('recruiter'), getApplicantsForJob);
router.patch('/:id/status', authorizeRoles('recruiter'), updateApplicationStatus);
router.get('/:id/resume', authorizeRoles('student', 'recruiter', 'admin'), downloadApplicantResume);

module.exports = router;
