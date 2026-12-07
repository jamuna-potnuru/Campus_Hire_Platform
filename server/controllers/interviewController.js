const Interview = require('../models/Interview');
const Application = require('../models/Application');
const { createNotification } = require('../utils/notificationHelper');
const { emitToUser } = require('../utils/socketManager');

const scheduleInterview = async (req, res, next) => {
  try {
    const {
      applicationId,
      round = 'Technical Interview',
      scheduledDate,
      scheduledTime,
      mode = 'Online',
      meetingDetails,
      notes = '',
    } = req.body;

    if (!applicationId || !scheduledDate || !scheduledTime || !meetingDetails) {
      return res.status(400).json({
        success: false,
        message: 'Application, date, time, and meeting/venue details are required.',
      });
    }

    const application = await Application.findById(applicationId).populate({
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
        message: 'You can only schedule interviews for your own job postings.',
      });
    }

    const existing = await Interview.findOne({ application: application._id });
    let interview;

    if (existing) {
      existing.round = String(round).trim();
      existing.scheduledDate = new Date(scheduledDate);
      existing.scheduledTime = String(scheduledTime).trim();
      existing.mode = mode;
      existing.meetingDetails = String(meetingDetails).trim();
      existing.notes = String(notes).trim();
      existing.status = 'Rescheduled';
      interview = await existing.save();
    } else {
      interview = await Interview.create({
        application: application._id,
        job: application.job._id,
        student: application.student,
        recruiter: req.user._id,
        company: application.job.company._id,
        round: String(round).trim(),
        scheduledDate: new Date(scheduledDate),
        scheduledTime: String(scheduledTime).trim(),
        mode,
        meetingDetails: String(meetingDetails).trim(),
        notes: String(notes).trim(),
        status: 'Scheduled',
      });
    }

    application.status = 'Interview Scheduled';
    application.statusHistory.push({
      status: 'Interview Scheduled',
      note: `${interview.round} scheduled on ${new Date(scheduledDate).toLocaleDateString()} at ${scheduledTime} (${mode})`,
      updatedAt: new Date(),
    });
    await application.save();

    await createNotification({
      recipient: application.student,
      title: existing ? 'Interview Rescheduled' : 'Interview Scheduled',
      message: `Your ${interview.round} for "${application.job.title}" at ${application.job.company?.name || 'Company'} is set for ${new Date(scheduledDate).toLocaleDateString()} at ${scheduledTime} (${mode}).`,
      type: 'interview',
      link: '/student/interviews',
    });

    emitToUser(application.student, 'interviews:updated', { interviewId: interview._id });
    emitToUser(application.student, 'applications:updated', { applicationId: application._id });

    const populated = await Interview.findById(interview._id)
      .populate('student', 'name email')
      .populate('job', 'title')
      .populate('company', 'name');

    return res.status(existing ? 200 : 201).json({
      success: true,
      message: existing ? 'Interview rescheduled successfully.' : 'Interview scheduled successfully.',
      interview: populated,
    });
  } catch (error) {
    return next(error);
  }
};

const getRecruiterInterviews = async (req, res, next) => {
  try {
    const interviews = await Interview.find({ recruiter: req.user._id })
      .populate('student', 'name email')
      .populate('job', 'title location')
      .populate('company', 'name')
      .populate('application', 'status')
      .sort({ scheduledDate: 1 });

    return res.status(200).json({
      success: true,
      interviews,
    });
  } catch (error) {
    return next(error);
  }
};

const getStudentInterviews = async (req, res, next) => {
  try {
    const interviews = await Interview.find({ student: req.user._id })
      .populate('job', 'title location jobType salary')
      .populate('company', 'name location website')
      .populate('application', 'status')
      .sort({ scheduledDate: 1 });

    return res.status(200).json({
      success: true,
      interviews,
    });
  } catch (error) {
    return next(error);
  }
};

const updateInterview = async (req, res, next) => {
  try {
    const interview = await Interview.findById(req.params.id)
      .populate('job', 'title')
      .populate('company', 'name');

    if (!interview) {
      return res.status(404).json({
        success: false,
        message: 'Interview record not found.',
      });
    }

    if (String(interview.recruiter) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You can only modify your own scheduled interviews.',
      });
    }

    const { round, scheduledDate, scheduledTime, mode, meetingDetails, notes, status } = req.body;
    if (round !== undefined) interview.round = String(round).trim();
    if (scheduledDate !== undefined) interview.scheduledDate = new Date(scheduledDate);
    if (scheduledTime !== undefined) interview.scheduledTime = String(scheduledTime).trim();
    if (mode !== undefined) interview.mode = mode;
    if (meetingDetails !== undefined) interview.meetingDetails = String(meetingDetails).trim();
    if (notes !== undefined) interview.notes = String(notes).trim();
    if (status !== undefined) interview.status = status;

    await interview.save();

    await createNotification({
      recipient: interview.student,
      title: `Interview ${interview.status}`,
      message: `Your interview for "${interview.job?.title || 'Job'}" at ${interview.company?.name || 'Company'} was updated (${interview.status}).`,
      type: 'interview',
      link: '/student/interviews',
    });

    emitToUser(interview.student, 'interviews:updated', { interviewId: interview._id });

    return res.status(200).json({
      success: true,
      message: 'Interview updated successfully.',
      interview,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  scheduleInterview,
  getRecruiterInterviews,
  getStudentInterviews,
  updateInterview,
};
