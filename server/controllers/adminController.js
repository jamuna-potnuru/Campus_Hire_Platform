const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const Company = require('../models/Company');
const Job = require('../models/Job');
const Application = require('../models/Application');
const Interview = require('../models/Interview');
const Notification = require('../models/Notification');
const { createNotification } = require('../utils/notificationHelper');
const { emitToRole, emitToUser } = require('../utils/socketManager');

const getAdminDashboard = async (_req, res, next) => {
  try {
    const [
      totalStudents,
      totalRecruiters,
      totalCompanies,
      totalJobs,
      pendingJobs,
      approvedJobs,
      totalApplications,
      selectedCount,
      recentPendingJobs,
      recentApplications,
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'recruiter' }),
      Company.countDocuments(),
      Job.countDocuments(),
      Job.countDocuments({ approvalStatus: 'pending' }),
      Job.countDocuments({ approvalStatus: 'approved' }),
      Application.countDocuments(),
      Application.countDocuments({ status: 'Selected' }),
      Job.find({ approvalStatus: 'pending' })
        .populate('company', 'name location')
        .populate('recruiter', 'name email')
        .sort({ createdAt: -1 })
        .limit(5),
      Application.find()
        .populate('student', 'name email')
        .populate({
          path: 'job',
          select: 'title',
          populate: { path: 'company', select: 'name' },
        })
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        totalStudents,
        totalRecruiters,
        totalCompanies,
        totalJobs,
        pendingJobs,
        approvedJobs,
        totalApplications,
        selectedCount,
      },
      recentPendingJobs,
      recentApplications,
    });
  } catch (error) {
    return next(error);
  }
};

const getStudents = async (_req, res, next) => {
  try {
    const students = await User.find({ role: 'student' }).sort({ createdAt: -1 }).lean();
    const studentIds = students.map((s) => s._id);
    const profiles = await StudentProfile.find({ user: { $in: studentIds } }).lean();
    const profileMap = new Map(profiles.map((p) => [String(p.user), p]));

    const appCounts = await Application.aggregate([
      { $match: { student: { $in: studentIds } } },
      { $group: { _id: '$student', count: { $sum: 1 } } },
    ]);
    const appCountMap = new Map(appCounts.map((c) => [String(c._id), c.count]));

    const result = students.map((student) => ({
      ...student,
      profile: profileMap.get(String(student._id)) || null,
      applicationCount: appCountMap.get(String(student._id)) || 0,
    }));

    return res.status(200).json({
      success: true,
      students: result,
    });
  } catch (error) {
    return next(error);
  }
};

const getRecruiters = async (_req, res, next) => {
  try {
    const recruiters = await User.find({ role: 'recruiter' }).sort({ createdAt: -1 }).lean();
    const recruiterIds = recruiters.map((r) => r._id);
    const companies = await Company.find({ recruiter: { $in: recruiterIds } }).lean();
    const companyMap = new Map(companies.map((c) => [String(c.recruiter), c]));

    const jobCounts = await Job.aggregate([
      { $match: { recruiter: { $in: recruiterIds } } },
      { $group: { _id: '$recruiter', count: { $sum: 1 } } },
    ]);
    const jobCountMap = new Map(jobCounts.map((c) => [String(c._id), c.count]));

    const result = recruiters.map((recruiter) => ({
      ...recruiter,
      company: companyMap.get(String(recruiter._id)) || null,
      jobCount: jobCountMap.get(String(recruiter._id)) || 0,
    }));

    return res.status(200).json({
      success: true,
      recruiters: result,
    });
  } catch (error) {
    return next(error);
  }
};

const toggleUserActiveStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user || user.role === 'admin') {
      return res.status(404).json({
        success: false,
        message: 'Target account not found.',
      });
    }

    user.isActive = !user.isActive;
    await user.save();

    return res.status(200).json({
      success: true,
      message: `${user.name}'s account is now ${user.isActive ? 'active' : 'deactivated'}.`,
      user: user.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};

const deleteStudentAccount = async (req, res, next) => {
  try {
    const user = await User.findOne({ _id: req.params.id, role: 'student' });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Student account not found.',
      });
    }

    await Promise.all([
      StudentProfile.deleteOne({ user: user._id }),
      Application.deleteMany({ student: user._id }),
      Interview.deleteMany({ student: user._id }),
      Notification.deleteMany({ recipient: user._id }),
      User.findByIdAndDelete(user._id),
    ]);

    return res.status(200).json({
      success: true,
      message: 'Student account and associated records deleted.',
    });
  } catch (error) {
    return next(error);
  }
};

const deleteRecruiterAccount = async (req, res, next) => {
  try {
    const user = await User.findOne({ _id: req.params.id, role: 'recruiter' });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Recruiter account not found.',
      });
    }

    const jobs = await Job.find({ recruiter: user._id }).select('_id');
    const jobIds = jobs.map((j) => j._id);

    await Promise.all([
      Interview.deleteMany({ $or: [{ recruiter: user._id }, { job: { $in: jobIds } }] }),
      Application.deleteMany({ job: { $in: jobIds } }),
      Job.deleteMany({ recruiter: user._id }),
      Company.deleteOne({ recruiter: user._id }),
      Notification.deleteMany({ recipient: user._id }),
      User.findByIdAndDelete(user._id),
    ]);

    return res.status(200).json({
      success: true,
      message: 'Recruiter account and associated company/jobs deleted.',
    });
  } catch (error) {
    return next(error);
  }
};

const getCompanies = async (_req, res, next) => {
  try {
    const companies = await Company.find()
      .populate('recruiter', 'name email isActive')
      .sort({ createdAt: -1 })
      .lean();

    const companyIds = companies.map((c) => c._id);
    const jobCounts = await Job.aggregate([
      { $match: { company: { $in: companyIds } } },
      { $group: { _id: '$company', count: { $sum: 1 } } },
    ]);
    const jobCountMap = new Map(jobCounts.map((j) => [String(j._id), j.count]));

    const result = companies.map((company) => ({
      ...company,
      jobCount: jobCountMap.get(String(company._id)) || 0,
    }));

    return res.status(200).json({
      success: true,
      companies: result,
    });
  } catch (error) {
    return next(error);
  }
};

const toggleCompanyVerification = async (req, res, next) => {
  try {
    const company = await Company.findById(req.params.id);
    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Company not found.',
      });
    }

    company.isVerified = !company.isVerified;
    await company.save();

    return res.status(200).json({
      success: true,
      message: `${company.name} marked as ${company.isVerified ? 'verified' : 'unverified'}.`,
      company,
    });
  } catch (error) {
    return next(error);
  }
};

const getAllJobsForAdmin = async (req, res, next) => {
  try {
    const { status = '' } = req.query;
    const query = {};
    if (status && ['pending', 'approved', 'rejected'].includes(status)) {
      query.approvalStatus = status;
    }

    const jobs = await Job.find(query)
      .populate('company', 'name industry location')
      .populate('recruiter', 'name email')
      .sort({ createdAt: -1 })
      .lean();

    const jobIds = jobs.map((j) => j._id);
    const appCounts = await Application.aggregate([
      { $match: { job: { $in: jobIds } } },
      { $group: { _id: '$job', count: { $sum: 1 } } },
    ]);
    const appMap = new Map(appCounts.map((c) => [String(c._id), c.count]));

    const enriched = jobs.map((j) => ({
      ...j,
      applicantCount: appMap.get(String(j._id)) || 0,
    }));

    return res.status(200).json({
      success: true,
      jobs: enriched,
    });
  } catch (error) {
    return next(error);
  }
};

const updateJobApproval = async (req, res, next) => {
  try {
    const { approvalStatus, rejectionReason = '' } = req.body;
    if (!['approved', 'rejected', 'pending'].includes(approvalStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid approval status.',
      });
    }

    const job = await Job.findById(req.params.id).populate('company', 'name');
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job posting not found.',
      });
    }

    job.approvalStatus = approvalStatus;
    job.rejectionReason = approvalStatus === 'rejected' ? String(rejectionReason).trim() : '';
    await job.save();

    await createNotification({
      recipient: job.recruiter,
      title: `Job Posting ${approvalStatus.charAt(0).toUpperCase() + approvalStatus.slice(1)}`,
      message:
        approvalStatus === 'approved'
          ? `Your job posting "${job.title}" has been approved and is now visible to eligible students.`
          : `Your job posting "${job.title}" was ${approvalStatus}.${job.rejectionReason ? ` Reason: ${job.rejectionReason}` : ''}`,
      type: 'job_approval',
      link: '/recruiter/jobs',
    });

    emitToRole('student', 'jobs:updated', {
      action: approvalStatus,
      jobId: job._id,
      title: job.title,
      companyName: job.company?.name || '',
    });
    emitToUser(job.recruiter, 'recruiter:jobs-updated', {
      action: approvalStatus,
      jobId: job._id,
    });
    emitToRole('admin', 'admin:jobs-updated', {
      action: approvalStatus,
      jobId: job._id,
    });

    return res.status(200).json({
      success: true,
      message: `Job "${job.title}" marked as ${approvalStatus}.`,
      job,
    });
  } catch (error) {
    return next(error);
  }
};

const adminDeleteJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job posting not found.',
      });
    }

    await Promise.all([
      Interview.deleteMany({ job: job._id }),
      Application.deleteMany({ job: job._id }),
      Job.findByIdAndDelete(job._id),
    ]);

    emitToRole('student', 'jobs:updated', { action: 'deleted', jobId: req.params.id });
    emitToUser(job.recruiter, 'recruiter:jobs-updated', { action: 'deleted', jobId: req.params.id });
    emitToRole('admin', 'admin:jobs-updated', { action: 'deleted', jobId: req.params.id });

    return res.status(200).json({
      success: true,
      message: 'Job posting deleted by administrator.',
    });
  } catch (error) {
    return next(error);
  }
};

const getAnalytics = async (_req, res, next) => {
  try {
    const [applications, jobs, companies, profiles] = await Promise.all([
      Application.find().populate('job', 'company title').lean(),
      Job.find().lean(),
      Company.find().lean(),
      StudentProfile.find().lean(),
    ]);

    const statusOrder = [
      'Applied',
      'Under Review',
      'Shortlisted',
      'Interview Scheduled',
      'Selected',
      'Rejected',
    ];
    const statusMap = new Map(statusOrder.map((s) => [s, 0]));
    applications.forEach((app) => {
      statusMap.set(app.status, (statusMap.get(app.status) || 0) + 1);
    });
    const statusBreakdown = statusOrder.map((status) => ({
      name: status,
      count: statusMap.get(status) || 0,
    }));

    const companyLookup = new Map(companies.map((c) => [String(c._id), c.name]));
    const companyStatsMap = new Map();
    applications.forEach((app) => {
      const compId = app.job?.company ? String(app.job.company) : 'unknown';
      const compName = companyLookup.get(compId) || 'Unknown Company';
      if (!companyStatsMap.has(compName)) {
        companyStatsMap.set(compName, {
          company: compName,
          applications: 0,
          shortlisted: 0,
          selected: 0,
        });
      }
      const entry = companyStatsMap.get(compName);
      entry.applications += 1;
      if (['Shortlisted', 'Interview Scheduled', 'Selected'].includes(app.status)) {
        entry.shortlisted += 1;
      }
      if (app.status === 'Selected') {
        entry.selected += 1;
      }
    });
    const companyWise = Array.from(companyStatsMap.values());

    const profileLookup = new Map(profiles.map((p) => [String(p._id), p]));
    const branchMap = new Map();
    applications.forEach((app) => {
      const profile = profileLookup.get(String(app.studentProfile));
      const branch = profile?.branch || 'Unspecified';
      if (!branchMap.has(branch)) {
        branchMap.set(branch, { branch, applications: 0, selected: 0 });
      }
      const item = branchMap.get(branch);
      item.applications += 1;
      if (app.status === 'Selected') item.selected += 1;
    });
    const branchWise = Array.from(branchMap.values());

    const summary = {
      totalApplications: applications.length,
      shortlistedOrFurther: applications.filter((a) =>
        ['Shortlisted', 'Interview Scheduled', 'Selected'].includes(a.status)
      ).length,
      selected: statusMap.get('Selected') || 0,
      approvedJobs: jobs.filter((j) => j.approvalStatus === 'approved').length,
      totalCompanies: companies.length,
    };

    return res.status(200).json({
      success: true,
      summary,
      statusBreakdown,
      companyWise,
      branchWise,
    });
  } catch (error) {
    return next(error);
  }
};

const getPlatformNotifications = async (_req, res, next) => {
  try {
    const notifications = await Notification.find()
      .populate('recipient', 'name email role')
      .sort({ createdAt: -1 })
      .limit(60);

    return res.status(200).json({
      success: true,
      notifications,
    });
  } catch (error) {
    return next(error);
  }
};

const broadcastNotification = async (req, res, next) => {
  try {
    const { targetRole = 'all', title, message } = req.body;

    if (!title || !message) {
      return res.status(400).json({
        success: false,
        message: 'Title and message are required.',
      });
    }

    const userFilter = { isActive: true };
    if (targetRole === 'student' || targetRole === 'recruiter') {
      userFilter.role = targetRole;
    } else {
      userFilter.role = { $in: ['student', 'recruiter'] };
    }

    const recipients = await User.find(userFilter).select('_id role');
    if (recipients.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No active users found for the selected audience.',
      });
    }

    const inserted = await Notification.insertMany(
      recipients.map((u) => ({
        recipient: u._id,
        title: String(title).trim(),
        message: String(message).trim(),
        type: 'system',
        link: u.role === 'student' ? '/student/notifications' : '/recruiter/notifications',
      }))
    );

    inserted.forEach((doc) => emitToUser(doc.recipient, 'notification:new', doc));

    return res.status(201).json({
      success: true,
      message: `Notification sent to ${recipients.length} user(s).`,
      sentCount: recipients.length,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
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
};
