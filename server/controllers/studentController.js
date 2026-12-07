const fs = require('fs');
const path = require('path');
const StudentProfile = require('../models/StudentProfile');
const User = require('../models/User');
const Application = require('../models/Application');
const Interview = require('../models/Interview');
const Job = require('../models/Job');
const Notification = require('../models/Notification');
const { checkEligibility } = require('../utils/eligibilityChecker');
const { RESUME_DIR } = require('../middleware/uploadMiddleware');

const getOrCreateProfile = async (userId) => {
  let profile = await StudentProfile.findOne({ user: userId }).populate('user', 'name email role isActive');
  if (!profile) {
    profile = await StudentProfile.create({ user: userId });
    profile = await StudentProfile.findById(profile._id).populate('user', 'name email role isActive');
  }
  return profile;
};

const getProfile = async (req, res, next) => {
  try {
    const profile = await getOrCreateProfile(req.user._id);
    return res.status(200).json({
      success: true,
      profile,
    });
  } catch (error) {
    return next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const {
      name,
      phone,
      college,
      branch,
      graduationYear,
      cgpa,
      activeBacklogs,
      skills,
      bio,
      linkedinUrl,
      githubUrl,
    } = req.body;

    if (name && String(name).trim().length >= 2) {
      await User.findByIdAndUpdate(req.user._id, { name: String(name).trim() });
    }

    const parsedSkills = Array.isArray(skills)
      ? skills.map((s) => String(s).trim()).filter(Boolean)
      : typeof skills === 'string'
        ? skills
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;

    const updateFields = {};
    if (phone !== undefined) updateFields.phone = String(phone).trim();
    if (college !== undefined) updateFields.college = String(college).trim();
    if (branch !== undefined) updateFields.branch = String(branch).trim();
    if (graduationYear !== undefined && graduationYear !== '') {
      const yearNum = Number(graduationYear);
      if (Number.isNaN(yearNum) || yearNum < 2020 || yearNum > 2035) {
        return res.status(400).json({
          success: false,
          message: 'Graduation year must be between 2020 and 2035.',
        });
      }
      updateFields.graduationYear = yearNum;
    }
    if (cgpa !== undefined && cgpa !== '') {
      const cgpaNum = Number(cgpa);
      if (Number.isNaN(cgpaNum) || cgpaNum < 0 || cgpaNum > 10) {
        return res.status(400).json({
          success: false,
          message: 'CGPA must be between 0 and 10.',
        });
      }
      updateFields.cgpa = cgpaNum;
    }
    if (activeBacklogs !== undefined && activeBacklogs !== '') {
      const backlogsNum = Number(activeBacklogs);
      if (Number.isNaN(backlogsNum) || backlogsNum < 0 || backlogsNum > 50) {
        return res.status(400).json({
          success: false,
          message: 'Active backlogs must be between 0 and 50.',
        });
      }
      updateFields.activeBacklogs = backlogsNum;
    }
    if (parsedSkills !== undefined) updateFields.skills = parsedSkills;
    if (bio !== undefined) updateFields.bio = String(bio).trim();
    if (linkedinUrl !== undefined) updateFields.linkedinUrl = String(linkedinUrl).trim();
    if (githubUrl !== undefined) updateFields.githubUrl = String(githubUrl).trim();

    const profile = await StudentProfile.findOneAndUpdate(
      { user: req.user._id },
      { $set: updateFields },
      { new: true, upsert: true, runValidators: true }
    ).populate('user', 'name email role isActive');

    return res.status(200).json({
      success: true,
      message: 'Student profile updated successfully.',
      profile,
    });
  } catch (error) {
    return next(error);
  }
};

const uploadStudentResume = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please select a valid PDF file to upload.',
      });
    }

    const existing = await StudentProfile.findOne({ user: req.user._id });
    if (existing?.resumeUrl) {
      const oldFilename = path.basename(existing.resumeUrl);
      const oldPath = path.join(RESUME_DIR, oldFilename);
      if (fs.existsSync(oldPath)) {
        fs.unlink(oldPath, () => {});
      }
    }

    const relativeUrl = `/uploads/resumes/${req.file.filename}`;
    const profile = await StudentProfile.findOneAndUpdate(
      { user: req.user._id },
      {
        $set: {
          resumeUrl: relativeUrl,
          resumeOriginalName: req.file.originalname,
          resumeUpdatedAt: new Date(),
        },
      },
      { new: true, upsert: true }
    ).populate('user', 'name email role isActive');

    return res.status(200).json({
      success: true,
      message: 'Resume uploaded successfully.',
      profile,
    });
  } catch (error) {
    return next(error);
  }
};

const downloadOwnResume = async (req, res, next) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user._id });
    if (!profile || !profile.resumeUrl) {
      return res.status(404).json({
        success: false,
        message: 'No resume uploaded yet.',
      });
    }

    const filename = path.basename(profile.resumeUrl);
    const filePath = path.join(RESUME_DIR, filename);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: 'Resume file could not be found on the server.',
      });
    }

    return res.download(filePath, profile.resumeOriginalName || filename);
  } catch (error) {
    return next(error);
  }
};

const getStudentDashboard = async (req, res, next) => {
  try {
    const profile = await getOrCreateProfile(req.user._id);

    const [applications, interviews, approvedJobs, unreadNotifications] = await Promise.all([
      Application.find({ student: req.user._id })
        .populate({
          path: 'job',
          select: 'title location salary jobType deadline',
          populate: { path: 'company', select: 'name location' },
        })
        .sort({ createdAt: -1 }),
      Interview.find({ student: req.user._id, status: { $in: ['Scheduled', 'Rescheduled'] } })
        .populate('job', 'title')
        .populate('company', 'name')
        .sort({ scheduledDate: 1 })
        .limit(5),
      Job.find({ approvalStatus: 'approved', isActive: true })
        .populate('company', 'name industry location isVerified')
        .sort({ createdAt: -1 }),
      Notification.countDocuments({ recipient: req.user._id, isRead: false }),
    ]);

    const statusCounts = {
      Applied: 0,
      'Under Review': 0,
      Shortlisted: 0,
      'Interview Scheduled': 0,
      Selected: 0,
      Rejected: 0,
    };

    const appliedMap = new Map();
    applications.forEach((app) => {
      if (statusCounts[app.status] !== undefined) {
        statusCounts[app.status] += 1;
      }
      if (app.job?._id) {
        appliedMap.set(String(app.job._id), app.status);
      }
    });

    let eligibleJobsCount = 0;
    const openJobs = approvedJobs.map((job) => {
      const eligibility = checkEligibility(profile, job);
      if (eligibility.isEligible) eligibleJobsCount += 1;
      return {
        ...job.toObject(),
        eligibility,
        hasApplied: appliedMap.has(String(job._id)),
        applicationStatus: appliedMap.get(String(job._id)) || null,
      };
    });

    const profileCompleted = Boolean(
      profile.college && profile.branch && profile.graduationYear && profile.cgpa !== undefined
    );

    return res.status(200).json({
      success: true,
      stats: {
        totalApplications: applications.length,
        shortlisted: statusCounts.Shortlisted,
        interviewsScheduled: interviews.length,
        selected: statusCounts.Selected,
        eligibleJobsCount,
        totalOpenJobs: approvedJobs.length,
        unreadNotifications,
        profileCompleted,
        hasResume: Boolean(profile.resumeUrl),
      },
      statusBreakdown: statusCounts,
      openJobs,
      recentApplications: applications.slice(0, 5),
      upcomingInterviews: interviews,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  uploadStudentResume,
  downloadOwnResume,
  getStudentDashboard,
};
