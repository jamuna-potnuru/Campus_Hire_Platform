const Job = require('../models/Job');
const Company = require('../models/Company');
const StudentProfile = require('../models/StudentProfile');
const Application = require('../models/Application');
const Interview = require('../models/Interview');
const User = require('../models/User');
const { checkEligibility } = require('../utils/eligibilityChecker');
const { createNotification } = require('../utils/notificationHelper');
const { emitToRole } = require('../utils/socketManager');
const { syncExternalJobs } = require('../services/externalJobsService');

const parseArrayField = (val, asNumber = false) => {
  const arr = Array.isArray(val)
    ? val
    : typeof val === 'string'
      ? val.split(',').map((item) => item.trim())
      : [];
  const cleaned = arr.map((item) => String(item).trim()).filter(Boolean);
  return asNumber ? cleaned.map(Number).filter((n) => !Number.isNaN(n)) : cleaned;
};

const createJob = async (req, res, next) => {
  try {
    const company = await Company.findOne({ recruiter: req.user._id });
    if (!company) {
      return res.status(400).json({
        success: false,
        message: 'Please complete your Company Profile before creating a job posting.',
      });
    }

    const {
      title,
      description,
      skills,
      location,
      jobType,
      salary,
      minCgpa,
      eligibleBranches,
      eligibleGraduationYears,
      maxBacklogs,
      openings,
      deadline,
    } = req.body;

    if (!title || !description || !location || !salary || !deadline) {
      return res.status(400).json({
        success: false,
        message: 'Title, description, location, salary, and deadline are required.',
      });
    }

    const parsedDeadline = new Date(deadline);
    if (Number.isNaN(parsedDeadline.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid application deadline date.',
      });
    }

    const parsedMinCgpa = minCgpa !== undefined ? Number(minCgpa) : 0;
    if (Number.isNaN(parsedMinCgpa) || parsedMinCgpa < 0 || parsedMinCgpa > 10) {
      return res.status(400).json({
        success: false,
        message: 'Minimum CGPA must be between 0 and 10.',
      });
    }

    const parsedMaxBacklogs = maxBacklogs !== undefined ? Number(maxBacklogs) : 0;
    if (Number.isNaN(parsedMaxBacklogs) || parsedMaxBacklogs < 0) {
      return res.status(400).json({
        success: false,
        message: 'Maximum allowed backlogs cannot be negative.',
      });
    }

    const parsedOpenings = openings !== undefined ? Number(openings) : 1;
    if (Number.isNaN(parsedOpenings) || parsedOpenings < 1) {
      return res.status(400).json({
        success: false,
        message: 'Number of openings must be at least 1.',
      });
    }

    const job = await Job.create({
      recruiter: req.user._id,
      company: company._id,
      title: String(title).trim(),
      description: String(description).trim(),
      skills: parseArrayField(skills),
      location: String(location).trim(),
      jobType: jobType || 'Full-time',
      salary: String(salary).trim(),
      minCgpa: parsedMinCgpa,
      eligibleBranches: parseArrayField(eligibleBranches),
      eligibleGraduationYears: parseArrayField(eligibleGraduationYears, true),
      maxBacklogs: parsedMaxBacklogs,
      openings: parsedOpenings,
      deadline: parsedDeadline,
      approvalStatus: 'pending',
    });

    const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
    await Promise.all(
      admins.map((admin) =>
        createNotification({
          recipient: admin._id,
          title: 'New Job Pending Approval',
          message: `${company.name} posted "${job.title}" and is awaiting placement approval.`,
          type: 'job_approval',
          link: '/admin/jobs',
        })
      )
    );

    const populated = await Job.findById(job._id).populate('company', 'name industry location');

    emitToRole('admin', 'admin:jobs-updated', { action: 'created', jobId: job._id });

    return res.status(201).json({
      success: true,
      message: 'Job created and submitted for placement cell approval.',
      job: populated,
    });
  } catch (error) {
    return next(error);
  }
};

const getJobs = async (req, res, next) => {
  try {
    const { search = '', location = '', jobType = '', eligibleOnly = '' } = req.query;

    const query = {
      approvalStatus: 'approved',
      isActive: true,
    };

    if (location.trim()) {
      query.location = { $regex: location.trim(), $options: 'i' };
    }
    if (jobType.trim()) {
      query.jobType = jobType.trim();
    }

    const jobs = await Job.find(query)
      .populate('company', 'name industry location website isVerified')
      .sort({ createdAt: -1 });

    let filteredJobs = jobs;
    if (search.trim()) {
      const term = search.trim().toLowerCase();
      filteredJobs = jobs.filter((job) => {
        const companyName = job.company?.name?.toLowerCase() || '';
        const title = job.title.toLowerCase();
        const skillsMatch = job.skills.some((s) => s.toLowerCase().includes(term));
        const loc = job.location.toLowerCase();
        return (
          title.includes(term) ||
          companyName.includes(term) ||
          skillsMatch ||
          loc.includes(term)
        );
      });
    }

    let profile = null;
    let appliedMap = new Map();

    if (req.user?.role === 'student') {
      const [studentProfile, myApps] = await Promise.all([
        StudentProfile.findOne({ user: req.user._id }),
        Application.find({ student: req.user._id }).select('job status'),
      ]);
      profile = studentProfile;
      myApps.forEach((app) => appliedMap.set(String(app.job), app.status));
    }

    let enriched = filteredJobs.map((job) => {
      const obj = job.toObject();
      if (req.user?.role === 'student') {
        obj.eligibility = checkEligibility(profile, job);
        obj.applicationStatus = appliedMap.get(String(job._id)) || null;
        obj.hasApplied = appliedMap.has(String(job._id));
      }
      return obj;
    });

    if (req.user?.role === 'student' && eligibleOnly === 'true') {
      enriched = enriched.filter((j) => j.eligibility?.isEligible);
    }

    return res.status(200).json({
      success: true,
      count: enriched.length,
      jobs: enriched,
    });
  } catch (error) {
    return next(error);
  }
};

const getRecruiterJobs = async (req, res, next) => {
  try {
    const jobs = await Job.find({ recruiter: req.user._id })
      .populate('company', 'name location')
      .sort({ createdAt: -1 });

    const jobIds = jobs.map((j) => j._id);
    const counts = jobIds.length
      ? await Application.aggregate([
          { $match: { job: { $in: jobIds } } },
          { $group: { _id: '$job', total: { $sum: 1 } } },
        ])
      : [];

    const countMap = new Map(counts.map((c) => [String(c._id), c.total]));
    const enriched = jobs.map((job) => ({
      ...job.toObject(),
      applicantCount: countMap.get(String(job._id)) || 0,
    }));

    return res.status(200).json({
      success: true,
      jobs: enriched,
    });
  } catch (error) {
    return next(error);
  }
};

const getJobById = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id).populate(
      'company',
      'name industry website location size description isVerified'
    );

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job posting not found.',
      });
    }

    if (req.user.role === 'student' && (job.approvalStatus !== 'approved' || !job.isActive)) {
      return res.status(403).json({
        success: false,
        message: 'This job posting is not available.',
      });
    }

    if (
      req.user.role === 'recruiter' &&
      String(job.recruiter) !== String(req.user._id) &&
      job.approvalStatus !== 'approved'
    ) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to view this job posting.',
      });
    }

    const jobData = job.toObject();

    if (req.user.role === 'student') {
      const [profile, existingApp] = await Promise.all([
        StudentProfile.findOne({ user: req.user._id }),
        Application.findOne({ job: job._id, student: req.user._id }),
      ]);
      jobData.eligibility = checkEligibility(profile, job);
      jobData.hasApplied = Boolean(existingApp);
      jobData.existingApplication = existingApp;
    }

    return res.status(200).json({
      success: true,
      job: jobData,
    });
  } catch (error) {
    return next(error);
  }
};

const checkJobEligibility = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job || job.approvalStatus !== 'approved' || !job.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Approved job posting not found.',
      });
    }

    const profile = await StudentProfile.findOne({ user: req.user._id });
    const eligibility = checkEligibility(profile, job);

    return res.status(200).json({
      success: true,
      eligibility,
    });
  } catch (error) {
    return next(error);
  }
};

const updateJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job posting not found.',
      });
    }

    if (String(job.recruiter) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You can only edit your own job postings.',
      });
    }

    const {
      title,
      description,
      skills,
      location,
      jobType,
      salary,
      minCgpa,
      eligibleBranches,
      eligibleGraduationYears,
      maxBacklogs,
      openings,
      deadline,
      isActive,
    } = req.body;

    if (title !== undefined) job.title = String(title).trim();
    if (description !== undefined) job.description = String(description).trim();
    if (skills !== undefined) job.skills = parseArrayField(skills);
    if (location !== undefined) job.location = String(location).trim();
    if (jobType !== undefined) job.jobType = jobType;
    if (salary !== undefined) job.salary = String(salary).trim();
    if (minCgpa !== undefined) job.minCgpa = Number(minCgpa);
    if (eligibleBranches !== undefined) job.eligibleBranches = parseArrayField(eligibleBranches);
    if (eligibleGraduationYears !== undefined) {
      job.eligibleGraduationYears = parseArrayField(eligibleGraduationYears, true);
    }
    if (maxBacklogs !== undefined) job.maxBacklogs = Number(maxBacklogs);
    if (openings !== undefined) job.openings = Number(openings);
    if (deadline !== undefined) job.deadline = new Date(deadline);
    if (isActive !== undefined) job.isActive = Boolean(isActive);

    if (job.approvalStatus === 'rejected') {
      job.approvalStatus = 'pending';
      job.rejectionReason = '';
    }

    await job.save();
    const populated = await Job.findById(job._id).populate('company', 'name location');

    emitToRole('admin', 'admin:jobs-updated', { action: 'updated', jobId: job._id });
    if (job.approvalStatus === 'approved') {
      emitToRole('student', 'jobs:updated', { action: 'updated', jobId: job._id });
    }

    return res.status(200).json({
      success: true,
      message: 'Job posting updated successfully.',
      job: populated,
    });
  } catch (error) {
    return next(error);
  }
};

const deleteJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job posting not found.',
      });
    }

    if (String(job.recruiter) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete your own job postings.',
      });
    }

    await Promise.all([
      Interview.deleteMany({ job: job._id }),
      Application.deleteMany({ job: job._id }),
      Job.findByIdAndDelete(job._id),
    ]);

    emitToRole('student', 'jobs:updated', { action: 'deleted', jobId: req.params.id });
    emitToRole('admin', 'admin:jobs-updated', { action: 'deleted', jobId: req.params.id });

    return res.status(200).json({
      success: true,
      message: 'Job posting deleted successfully.',
    });
  } catch (error) {
    return next(error);
  }
};

const getExternalJobs = async (req, res, next) => {
  try {
    const {
      search = '',
      company = '',
      location = '',
      jobType = '',
      refresh = '',
    } = req.query;

    const data = await syncExternalJobs({ force: refresh === 'true' });
    let list = data.jobs || [];

    if (company.trim() && company.trim().toLowerCase() !== 'all') {
      const compTerm = company.trim().toLowerCase();
      list = list.filter((j) => j.companyName.toLowerCase().includes(compTerm));
    }

    if (location.trim()) {
      const locTerm = location.trim().toLowerCase();
      list = list.filter((j) => (j.location || '').toLowerCase().includes(locTerm));
    }

    if (jobType.trim()) {
      list = list.filter((j) => j.jobType === jobType.trim());
    }

    if (search.trim()) {
      const term = search.trim().toLowerCase();
      list = list.filter(
        (j) =>
          j.title.toLowerCase().includes(term) ||
          j.companyName.toLowerCase().includes(term) ||
          (j.location || '').toLowerCase().includes(term) ||
          (j.skills || []).some((s) => s.toLowerCase().includes(term))
      );
    }

    return res.status(200).json({
      success: true,
      count: list.length,
      lastSyncedAt: data.lastSyncedAt,
      sources: data.sources,
      jobs: list,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createJob,
  getJobs,
  getExternalJobs,
  getRecruiterJobs,
  getJobById,
  checkJobEligibility,
  updateJob,
  deleteJob,
};
