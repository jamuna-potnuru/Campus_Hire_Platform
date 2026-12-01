const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const Company = require('../models/Company');
const Job = require('../models/Job');
const Application = require('../models/Application');
const Interview = require('../models/Interview');
const Notification = require('../models/Notification');
const { RESUME_DIR } = require('../middleware/uploadMiddleware');

dotenv.config();

const createMinimalPdf = (filePath, studentName, branch) => {
  const safeText = `CampusHire Sample Resume - ${studentName} (${branch})`.replace(/[()]/g, '');
  const pdfContent = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length ${44 + safeText.length} >> stream
BT /F1 14 Tf 50 720 Td (${safeText}) Tj ET
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000241 00000 n 
0000000340 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
410
%%EOF`;
  fs.writeFileSync(filePath, pdfContent);
};

const seedAll = async () => {
  try {
    await connectDB();
    fs.mkdirSync(RESUME_DIR, { recursive: true });

    // 1. Ensure Admin
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@campushire.edu').toLowerCase().trim();
    let admin = await User.findOne({ email: adminEmail });
    if (!admin) {
      admin = await User.create({
        name: process.env.ADMIN_NAME || 'Placement Administrator',
        email: adminEmail,
        password: process.env.ADMIN_PASSWORD || 'Admin@123456',
        role: 'admin',
      });
    }

    // 2. Seed Students
    const studentDefs = [
      {
        name: 'Aarav Sharma',
        email: 'aarav.sharma@campushire.edu',
        phone: '+91 9876543210',
        college: 'National Institute of Technology',
        branch: 'Computer Science',
        graduationYear: 2027,
        cgpa: 8.9,
        activeBacklogs: 0,
        skills: ['React', 'Node.js', 'MongoDB', 'JavaScript', 'SQL'],
        bio: 'Full-stack developer passionate about scalable web applications and distributed systems.',
      },
      {
        name: 'Priya Patel',
        email: 'priya.patel@campushire.edu',
        phone: '+91 9876543211',
        college: 'National Institute of Technology',
        branch: 'Information Technology',
        graduationYear: 2027,
        cgpa: 9.2,
        activeBacklogs: 0,
        skills: ['TypeScript', 'React', 'Python', 'Data Structures', 'AWS'],
        bio: 'Cloud and backend enthusiast with strong algorithmic problem-solving skills.',
      },
      {
        name: 'Rohan Verma',
        email: 'rohan.verma@campushire.edu',
        phone: '+91 9876543212',
        college: 'National Institute of Technology',
        branch: 'Electronics & Communication',
        graduationYear: 2027,
        cgpa: 7.4,
        activeBacklogs: 1,
        skills: ['C++', 'Embedded Systems', 'JavaScript', 'Git'],
        bio: 'ECE undergrad exploring software engineering and IoT systems.',
      },
      {
        name: 'Sneha Iyer',
        email: 'sneha.iyer@campushire.edu',
        phone: '+91 9876543213',
        college: 'National Institute of Technology',
        branch: 'Computer Science',
        graduationYear: 2027,
        cgpa: 8.4,
        activeBacklogs: 0,
        skills: ['Java', 'Spring Boot', 'React', 'PostgreSQL', 'Docker'],
        bio: 'Backend systems engineer focused on clean APIs and microservices.',
      },
    ];

    const students = [];
    for (const def of studentDefs) {
      let user = await User.findOne({ email: def.email });
      if (!user) {
        user = await User.create({
          name: def.name,
          email: def.email,
          password: 'Student@123',
          role: 'student',
        });
      }

      const resumeFilename = `seed-resume-${user._id}.pdf`;
      const resumePath = path.join(RESUME_DIR, resumeFilename);
      createMinimalPdf(resumePath, def.name, def.branch);

      const profile = await StudentProfile.findOneAndUpdate(
        { user: user._id },
        {
          $set: {
            phone: def.phone,
            college: def.college,
            branch: def.branch,
            graduationYear: def.graduationYear,
            cgpa: def.cgpa,
            activeBacklogs: def.activeBacklogs,
            skills: def.skills,
            bio: def.bio,
            resumeUrl: `/uploads/resumes/${resumeFilename}`,
            resumeOriginalName: `${def.name.replace(/\s+/g, '_')}_Resume.pdf`,
            resumeUpdatedAt: new Date(),
          },
        },
        { new: true, upsert: true }
      );
      students.push({ user, profile });
    }

    // 3. Seed Recruiters & Companies
    const recruiterDefs = [
      {
        name: 'Ananya Rao',
        email: 'hr@technova.com',
        company: {
          name: 'TechNova Systems',
          industry: 'Enterprise SaaS & Cloud',
          website: 'https://technova.example.com',
          location: 'Bengaluru',
          size: '500-1000',
          description: 'Building next-generation developer productivity and enterprise cloud tooling.',
          isVerified: true,
        },
      },
      {
        name: 'Vikram Mehta',
        email: 'talent@finbridge.io',
        company: {
          name: 'FinBridge Analytics',
          industry: 'FinTech & Data Platforms',
          website: 'https://finbridge.example.com',
          location: 'Hyderabad',
          size: '200-500',
          description: 'Real-time payment intelligence and risk analytics for global financial institutions.',
          isVerified: true,
        },
      },
      {
        name: 'Meera Nair',
        email: 'careers@cloudaxis.in',
        company: {
          name: 'CloudAxis Labs',
          industry: 'Cloud Infrastructure',
          website: 'https://cloudaxis.example.com',
          location: 'Pune',
          size: '100-200',
          description: 'Automated Kubernetes orchestration and observability solutions.',
          isVerified: true,
        },
      },
    ];

    const recruiters = [];
    for (const def of recruiterDefs) {
      let user = await User.findOne({ email: def.email });
      if (!user) {
        user = await User.create({
          name: def.name,
          email: def.email,
          password: 'Recruiter@123',
          role: 'recruiter',
        });
      }

      const company = await Company.findOneAndUpdate(
        { recruiter: user._id },
        { $set: { ...def.company, recruiter: user._id } },
        { new: true, upsert: true }
      );
      recruiters.push({ user, company });
    }

    // 4. Seed Jobs (only if none exist yet for clean idempotency)
    const existingJobsCount = await Job.countDocuments();
    if (existingJobsCount === 0) {
      const futureDate = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

      const jobs = await Job.insertMany([
        {
          recruiter: recruiters[0].user._id,
          company: recruiters[0].company._id,
          title: 'Software Development Engineer (Full-Stack)',
          description:
            'Join TechNova core engineering to build scalable React and Node.js services. You will collaborate with product managers and architects across the full SDLC.',
          skills: ['React', 'Node.js', 'MongoDB', 'JavaScript', 'REST APIs'],
          location: 'Bengaluru',
          jobType: 'Full-time',
          salary: '14 LPA',
          minCgpa: 7.5,
          eligibleBranches: ['Computer Science', 'Information Technology'],
          eligibleGraduationYears: [2027],
          maxBacklogs: 0,
          openings: 8,
          deadline: futureDate(45),
          approvalStatus: 'approved',
        },
        {
          recruiter: recruiters[1].user._id,
          company: recruiters[1].company._id,
          title: 'Backend Platform Engineer',
          description:
            'Design low-latency microservices and analytics pipelines powering FinBridge real-time scoring engines.',
          skills: ['Java', 'Node.js', 'SQL', 'Docker', 'System Design'],
          location: 'Hyderabad',
          jobType: 'Full-time',
          salary: '16 LPA',
          minCgpa: 8.0,
          eligibleBranches: ['Computer Science', 'Information Technology', 'Electronics & Communication'],
          eligibleGraduationYears: [2027],
          maxBacklogs: 0,
          openings: 5,
          deadline: futureDate(40),
          approvalStatus: 'approved',
        },
        {
          recruiter: recruiters[2].user._id,
          company: recruiters[2].company._id,
          title: 'Cloud Infrastructure Intern',
          description:
            'Six-month paid internship working on CI/CD automation, container networking, and observability dashboards with potential PPO.',
          skills: ['Linux', 'Docker', 'Git', 'JavaScript'],
          location: 'Pune',
          jobType: 'Internship + PPO',
          salary: '45,000 / month',
          minCgpa: 7.0,
          eligibleBranches: [
            'Computer Science',
            'Information Technology',
            'Electronics & Communication',
          ],
          eligibleGraduationYears: [2027, 2028],
          maxBacklogs: 1,
          openings: 6,
          deadline: futureDate(35),
          approvalStatus: 'approved',
        },
        {
          recruiter: recruiters[0].user._id,
          company: recruiters[0].company._id,
          title: 'Associate Product Engineer',
          description:
            'Work closely with UI/UX teams to craft accessible, data-driven SaaS interfaces and frontend tooling.',
          skills: ['HTML5', 'CSS3', 'React', 'TypeScript'],
          location: 'Remote / Bengaluru',
          jobType: 'Full-time',
          salary: '11 LPA',
          minCgpa: 7.0,
          eligibleBranches: ['Computer Science', 'Information Technology'],
          eligibleGraduationYears: [2027],
          maxBacklogs: 0,
          openings: 4,
          deadline: futureDate(50),
          approvalStatus: 'approved',
        },
        {
          recruiter: recruiters[1].user._id,
          company: recruiters[1].company._id,
          title: 'Data Engineering Analyst',
          description:
            'Build ETL pipelines and analytics schemas for financial reporting. Pending placement cell review.',
          skills: ['SQL', 'Python', 'ETL'],
          location: 'Hyderabad',
          jobType: 'Full-time',
          salary: '12 LPA',
          minCgpa: 7.5,
          eligibleBranches: ['Computer Science', 'Information Technology'],
          eligibleGraduationYears: [2027],
          maxBacklogs: 0,
          openings: 3,
          deadline: futureDate(60),
          approvalStatus: 'pending',
        },
      ]);

      // 5. Seed Applications, Interviews & Notifications
      const app1 = await Application.create({
        job: jobs[0]._id,
        student: students[0].user._id,
        studentProfile: students[0].profile._id,
        status: 'Interview Scheduled',
        coverNote: 'Built multiple MERN applications and contributed to campus portals.',
        resumeUrl: students[0].profile.resumeUrl,
        recruiterNotes: 'Strong full-stack portfolio. Proceeding to technical round.',
        statusHistory: [
          { status: 'Applied', note: 'Application submitted' },
          { status: 'Shortlisted', note: 'Resume shortlisted by TechNova' },
          { status: 'Interview Scheduled', note: 'Technical Round 1 scheduled' },
        ],
      });

      await Interview.create({
        application: app1._id,
        job: jobs[0]._id,
        student: students[0].user._id,
        recruiter: recruiters[0].user._id,
        company: recruiters[0].company._id,
        round: 'Technical Round 1',
        scheduledDate: futureDate(5),
        scheduledTime: '11:00 AM',
        mode: 'Online',
        meetingDetails: 'https://meet.technova.example.com/campus-round-1',
        notes: 'Please keep a code editor ready for live problem solving.',
        status: 'Scheduled',
      });

      const app2 = await Application.create({
        job: jobs[0]._id,
        student: students[1].user._id,
        studentProfile: students[1].profile._id,
        status: 'Selected',
        coverNote: 'Excited to contribute to TechNova cloud architecture.',
        resumeUrl: students[1].profile.resumeUrl,
        recruiterNotes: 'Outstanding system design and coding interview performance.',
        statusHistory: [
          { status: 'Applied', note: 'Application submitted' },
          { status: 'Shortlisted', note: 'Shortlisted after resume screening' },
          { status: 'Interview Scheduled', note: 'Final interview completed' },
          { status: 'Selected', note: 'Offer extended!' },
        ],
      });

      await Application.create({
        job: jobs[1]._id,
        student: students[3].user._id,
        studentProfile: students[3].profile._id,
        status: 'Shortlisted',
        coverNote: 'Experienced with distributed APIs and PostgreSQL.',
        resumeUrl: students[3].profile.resumeUrl,
        statusHistory: [
          { status: 'Applied', note: 'Application submitted' },
          { status: 'Under Review', note: 'Reviewing backend projects' },
          { status: 'Shortlisted', note: 'Shortlisted for upcoming technical round' },
        ],
      });

      await Application.create({
        job: jobs[2]._id,
        student: students[2].user._id,
        studentProfile: students[2].profile._id,
        status: 'Under Review',
        coverNote: 'Keen to learn Kubernetes and cloud automation.',
        resumeUrl: students[2].profile.resumeUrl,
        statusHistory: [
          { status: 'Applied', note: 'Application submitted' },
          { status: 'Under Review', note: 'Recruiter reviewing profile' },
        ],
      });

      await Application.create({
        job: jobs[3]._id,
        student: students[0].user._id,
        studentProfile: students[0].profile._id,
        status: 'Applied',
        coverNote: 'Passionate about modern React UI engineering.',
        resumeUrl: students[0].profile.resumeUrl,
        statusHistory: [{ status: 'Applied', note: 'Application submitted' }],
      });

      await Notification.insertMany([
        {
          recipient: students[0].user._id,
          title: 'Interview Scheduled',
          message:
            'Your Technical Round 1 for "Software Development Engineer (Full-Stack)" at TechNova Systems is scheduled at 11:00 AM.',
          type: 'interview',
          link: '/student/interviews',
        },
        {
          recipient: students[1].user._id,
          title: 'Application Status: Selected',
          message:
            'Congratulations! You have been Selected for "Software Development Engineer (Full-Stack)" at TechNova Systems.',
          type: 'status_update',
          link: '/student/applications',
        },
        {
          recipient: students[3].user._id,
          title: 'Application Status: Shortlisted',
          message:
            'Your application for "Backend Platform Engineer" at FinBridge Analytics is now Shortlisted.',
          type: 'status_update',
          link: '/student/applications',
        },
        {
          recipient: recruiters[0].user._id,
          title: 'New Job Application Received',
          message: 'Aarav Sharma applied for "Associate Product Engineer" (TechNova Systems).',
          type: 'application',
          link: `/recruiter/jobs/${jobs[3]._id}/applicants`,
        },
        {
          recipient: admin._id,
          title: 'New Job Pending Approval',
          message: 'FinBridge Analytics posted "Data Engineering Analyst" awaiting placement approval.',
          type: 'job_approval',
          link: '/admin/jobs',
        },
      ]);

      console.log(`Seeded ${jobs.length} jobs, sample applications, interviews, and notifications.`);
    } else {
      console.log('Jobs already present in database; skipped duplicate job seeding.');
    }

    console.log('Sample seed completed successfully!');
  } catch (error) {
    console.error('Seed error:', error);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedAll();
