const express = require('express');
const {
  getAdminDashboard,
  getStudents,
  getRecruiters,
  toggleUserActiveStatus,
  deleteStudentAccount,
  deleteRecruiterAccount,
  getCompanies,
  toggleCompanyVerification,
  getAllJobsForAdmin,
  updateJobApproval,
  adminDeleteJob,
  getAnalytics,
  getPlatformNotifications,
  broadcastNotification,
} = require('../controllers/adminController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorizeRoles('admin'));

router.get('/dashboard', getAdminDashboard);
router.get('/students', getStudents);
router.patch('/users/:id/toggle-status', toggleUserActiveStatus);
router.delete('/students/:id', deleteStudentAccount);

router.get('/recruiters', getRecruiters);
router.delete('/recruiters/:id', deleteRecruiterAccount);

router.get('/companies', getCompanies);
router.patch('/companies/:id/verify', toggleCompanyVerification);

router.get('/jobs', getAllJobsForAdmin);
router.patch('/jobs/:id/approval', updateJobApproval);
router.delete('/jobs/:id', adminDeleteJob);

router.get('/analytics', getAnalytics);
router.get('/notifications', getPlatformNotifications);
router.post('/notifications/broadcast', broadcastNotification);

module.exports = router;
