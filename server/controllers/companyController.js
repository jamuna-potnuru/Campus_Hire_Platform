const Company = require('../models/Company');
const Job = require('../models/Job');
const Application = require('../models/Application');
const Interview = require('../models/Interview');
const Notification = require('../models/Notification');

const getMyCompany = async (req, res, next) => {
  try {
    const company = await Company.findOne({ recruiter: req.user._id });
    return res.status(200).json({
      success: true,
      company,
    });
  } catch (error) {
    return next(error);
  }
};

const upsertMyCompany = async (req, res, next) => {
  try {
    const { name, industry, website, location, size, description } = req.body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Company name is required.',
      });
    }

    const company = await Company.findOneAndUpdate(
      { recruiter: req.user._id },
      {
        $set: {
          recruiter: req.user._id,
          name: String(name).trim(),
          industry: industry !== undefined ? String(industry).trim() : '',
          website: website !== undefined ? String(website).trim() : '',
          location: location !== undefined ? String(location).trim() : '',
          size: size !== undefined ? String(size).trim() : '50-200',
          description: description !== undefined ? String(description).trim() : '',
        },
      },
      { new: true, upsert: true, runValidators: true }
    );

    return res.status(200).json({
      success: true,
      message: 'Company profile saved successfully.',
      company,
    });
  } catch (error) {
    return next(error);
  }
};

const getRecruiterDashboard = async (req, res, next) => {
  try {
    const [company, jobs, interviews, unreadNotifications] = await Promise.all([
      Company.findOne({ recruiter: req.user._id }),
      Job.find({ recruiter: req.user._id }).sort({ createdAt: -1 }),
      Interview.find({ recruiter: req.user._id, status: { $in: ['Scheduled', 'Rescheduled'] } })
        .populate('student', 'name email')
        .populate('job', 'title')
        .sort({ scheduledDate: 1 })
        .limit(5),
      Notification.countDocuments({ recipient: req.user._id, isRead: false }),
    ]);

    const jobIds = jobs.map((j) => j._id);
    const applications = jobIds.length
      ? await Application.find({ job: { $in: jobIds } })
          .populate('student', 'name email')
          .populate('job', 'title')
          .sort({ createdAt: -1 })
      : [];

    const shortlisted = applications.filter((a) => a.status === 'Shortlisted').length;
    const selected = applications.filter((a) => a.status === 'Selected').length;

    return res.status(200).json({
      success: true,
      hasCompanyProfile: Boolean(company),
      company,
      stats: {
        totalJobs: jobs.length,
        approvedJobs: jobs.filter((j) => j.approvalStatus === 'approved').length,
        pendingJobs: jobs.filter((j) => j.approvalStatus === 'pending').length,
        totalApplicants: applications.length,
        shortlisted,
        interviewsScheduled: interviews.length,
        selected,
        unreadNotifications,
      },
      recentJobs: jobs.slice(0, 5),
      recentApplications: applications.slice(0, 5),
      upcomingInterviews: interviews,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getMyCompany,
  upsertMyCompany,
  getRecruiterDashboard,
};
