const express = require('express');
const {
  getMyCompany,
  upsertMyCompany,
  getRecruiterDashboard,
} = require('../controllers/companyController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorizeRoles('recruiter'));

router.get('/me', getMyCompany);
router.put('/me', upsertMyCompany);
router.get('/dashboard', getRecruiterDashboard);

module.exports = router;
