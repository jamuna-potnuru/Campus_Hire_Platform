const express = require('express');
const {
  createJob,
  getJobs,
  getRecruiterJobs,
  getJobById,
  checkJobEligibility,
  updateJob,
  deleteJob,
} = require('../controllers/jobController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getJobs);
router.post('/', authorizeRoles('recruiter'), createJob);
router.get('/recruiter/mine', authorizeRoles('recruiter'), getRecruiterJobs);
router.get('/:id/eligibility', authorizeRoles('student'), checkJobEligibility);
router.get('/:id', getJobById);
router.put('/:id', authorizeRoles('recruiter'), updateJob);
router.delete('/:id', authorizeRoles('recruiter'), deleteJob);

module.exports = router;
