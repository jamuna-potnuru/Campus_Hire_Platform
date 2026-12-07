const fs = require('fs');
const path = require('path');
const Application = require('../models/Application');
const Job = require('../models/Job');
const StudentProfile = require('../models/StudentProfile');
const Interview = require('../models/Interview');
const { checkEligibility } = require('../utils/eligibilityChecker');
const { createNotification } = require('../utils/notificationHelper');
const { emitToRole, emitToUser } = require('../utils/socketManager');
const { RESUME_DIR } = require('../middleware/uploadMiddleware');

const applyForJob = async (req, res, next) => {
  try {
    const { jobId, coverNote = '' } = req.body;

    if (!jobId) {
      return res.status(400).json({
        success: false,
        message: 'Job ID is required.',
      });
    }

    const job = await Job.findById(jobId).populate('company', 'name');
    if (!job || job.approvalStatus !== 'approved' || !job.isActive) {
      return res.status(404).json({
        success: false,
        message: 'This job posting is not open for applications.',
      });
    }

    const profile = await StudentProfile.findOne({ user: req.user._id });
    const eligibility = checkEligibility(profile, job);
    if (!eligibility.isEligible) {
      return res.status(403).json({
        success: false,
        message: eligibility.reasons[0] || 'You are not eligible to apply for this job.',
        eligibility,
      });
    }

    const existing = await Application.findOne({
      job: job._id,
      student: req.user._id,
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'You have already applied to this job.',
      });
    }

    const application = await Application.create({
      job: job._id,
      student: req.user._id,
      studentProfile: profile._id,
      status: 'Applied',
      coverNote: String(coverNote).trim(),
      resumeUrl: profile.resumeUrl || '',
      statusHistory: [
        {
          status: 'Applied',
          note: 'Application submitted by student',
          updatedAt: new Date(),
        },
      ],
    });

    await createNotification({
      recipient: job.recruiter,
      title: 'New Job Application Received',
      message: `${req.user.name} applied for "${job.title}" (${job.company?.name || 'Your Company'}).`,
      type: 'application',
      link: `/recruiter/jobs/${job._id}/applicants`,
    });

    emitToUser(job.recruiter, 'applications:updated', { jobId: job._id });
    emitToRole('admin', 'admin:dashboard-updated', {});

    return res.status(201).json({
      success: true,
      message: 'Application submitted successfully.',
      application,
    });
  } catch (error) {
    return next(error);
  }
};

const getMyApplications = async (req, res, next) => {
  try {
    const applications = await Application.find({ student: req.user._id })
      .populate({
        path: 'job',
        select: 'title location salary jobType deadline approvalStatus',
        populate: { path: 'company', select: 'name industry location' },
      })
      .sort({ createdAt: -1 });

    const appIds = applications.map((a) => a._id);
    const interviews = appIds.length
      ? await Interview.find({ application: { $in: appIds } })
      : [];
    const interviewMap = new Map(interviews.map((iv) => [String(iv.application), iv]));

    const enriched = applications.map((app) => ({
      ...app.toObject(),
      interview: interviewMap.get(String(app._id)) || null,
    }));

    return res.status(200).json({
      success: true,
      applications: enriched,
    });
  } catch (error) {
    return next(error);
  }
};

const getApplicantsForJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.jobId).populate('company', 'name');
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job posting not found.',
      });
    }

    if (String(job.recruiter) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You can only view applicants for your own job postings.',
      });
    }

    const applications = await Application.find({ job: job._id })
      .populate('student', 'name email isActive')
      .populate(
        'studentProfile',
        'phone college branch graduationYear cgpa activeBacklogs skills resumeUrl resumeOriginalName bio linkedinUrl githubUrl'
      )
      .sort({ createdAt: -1 });

    const appIds = applications.map((a) => a._id);
    const interviews = appIds.length
      ? await Interview.find({ application: { $in: appIds } })
      : [];
    const interviewMap = new Map(interviews.map((iv) => [String(iv.application), iv]));

    const enriched = applications.map((app) => ({
      ...app.toObject(),
      interview: interviewMap.get(String(app._id)) || null,
    }));

    return res.status(200).json({
      success: true,
      job,
      applications: enriched,
    });
  } catch (error) {
    return next(error);
  }
};

const updateApplicationStatus = async (req, res, next) => {
  try {
    const { status, recruiterNotes = '' } = req.body;

    if (!Application.APPLICATION_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed values: ${Application.APPLICATION_STATUSES.join(', ')}`,
      });
    }

    const application = await Application.findById(req.params.id).populate({
      path: 'job',
      populate: { path: 'company', select: 'name' },
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found.',
      });
    }

    if (!application.job || String(application.job.recruiter) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You can only update applications for your own job postings.',
      });
    }

    application.status = status;
    if (recruiterNotes !== undefined) {
      application.recruiterNotes = String(recruiterNotes).trim();
    }
    application.statusHistory.push({
      status,
      note: recruiterNotes ? String(recruiterNotes).trim() : `Status updated to ${status}`,
      updatedAt: new Date(),
    });

    await application.save();

    await createNotification({
      recipient: application.student,
      title: `Application Status: ${status}`,
      message: `Your application for "${application.job.title}" at ${application.job.company?.name || 'the company'} is now "${status}".`,
      type: 'status_update',
      link: '/student/applications',
    });

    emitToUser(application.student, 'applications:updated', {
      applicationId: application._id,
      status,
    });

    return res.status(200).json({
      success: true,
      message: `Application status updated to ${status}.`,
      application,
    });
  } catch (error) {
    return next(error);
  }
};

const downloadApplicantResume = async (req, res, next) => {
  try {
    const application = await Application.findById(req.params.id)
      .populate('job', 'recruiter')
      .populate('studentProfile', 'resumeUrl resumeOriginalName');

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found.',
      });
    }

    const isStudentOwner = String(application.student) === String(req.user._id);
    const isRecruiterOwner =
      req.user.role === 'recruiter' &&
      application.job &&
      String(application.job.recruiter) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (!isStudentOwner && !isRecruiterOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to download this resume.',
      });
    }

    const resumeUrl = application.studentProfile?.resumeUrl || application.resumeUrl;
    if (!resumeUrl) {
      return res.status(404).json({
        success: false,
        message: 'No resume has been uploaded by this student.',
      });
    }

    const filename = path.basename(resumeUrl);
    const resolvedPath = path.resolve(RESUME_DIR, filename);
    if (!resolvedPath.startsWith(path.resolve(RESUME_DIR)) || !fs.existsSync(resolvedPath)) {
      return res.status(404).json({
        success: false,
        message: 'Resume file not found on server.',
      });
    }

    return res.download(
      resolvedPath,
      application.studentProfile?.resumeOriginalName || filename
    );
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  applyForJob,
  getMyApplications,
  getApplicantsForJob,
  updateApplicationStatus,
  downloadApplicantResume,
};
