# CampusHire – Smart Campus Placement Management System

CampusHire is a full-stack SaaS web application that connects **Students**, **Recruiters**, and **Placement Administrators** on a unified campus recruitment platform.

---

## Tech Stack

- **Frontend:** React.js (Vite), JavaScript, HTML5, CSS3, React Router DOM, Axios, Recharts
- **Backend:** Node.js, Express.js, REST APIs, JWT Authentication, `bcryptjs`, Multer, Helmet, CORS
- **Database:** MongoDB with Mongoose ODM

---

## Key Features

### Student Portal
- Registration and JWT-authenticated login
- Academic profile management (college, branch, graduation year, CGPA, active backlogs, skills, bio, social links)
- Secure PDF resume upload, replacement, and download (max 5 MB, PDF-only)
- Browse approved campus job postings with search & filters (role, company, location, job type, eligible only)
- **Smart Eligibility Checker** showing *Eligible* / *Not Eligible* with exact reasons (CGPA, branch, graduation year, backlogs, deadline)
- Apply to eligible jobs with duplicate-application prevention
- Real-time application tracking pipeline (`Applied` → `Under Review` → `Shortlisted` → `Interview Scheduled` → `Selected` / `Rejected`)
- View scheduled interviews and placement notifications

### Recruiter Portal
- Registration, login, and Company Profile management
- Create, edit, and delete job postings with custom eligibility criteria
- View applicants per job, inspect full student profiles, and download uploaded PDF resumes
- Update application statuses and record recruiter notes
- Schedule or reschedule interviews (date, time, mode, meeting link/venue, instructions)
- Receive notifications when students apply or placement admins review postings

### Placement Admin Portal
- Secure admin login (seeded via CLI script — never exposed on public registration)
- Overview dashboard with live MongoDB statistics
- Manage student and recruiter accounts (activate/deactivate or delete)
- Verify partner companies
- Approve or reject recruiter job postings (only approved jobs are visible to students)
- Interactive Recharts placement analytics (pipeline breakdown, company-wise funnel, branch-wise stats)
- Broadcast platform announcements to students, recruiters, or all users

---

## Project Structure

```text
Campus_Hire_Platform/
├── client/
│   ├── src/
│   │   ├── components/      # Navbar, Footer, Loader, ConfirmDialog, EmptyState, StatusBadge, NotificationsView
│   │   ├── context/         # AuthContext, ToastContext
│   │   ├── layouts/         # PublicLayout, DashboardLayout
│   │   ├── pages/           # Public, Student, Recruiter, and Admin pages
│   │   ├── services/        # Axios API client with JWT interceptor
│   │   ├── utils/           # Constants and helpers
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   └── vite.config.js
├── server/
│   ├── config/              # MongoDB connection
│   ├── controllers/         # Auth, Student, Company, Job, Application, Interview, Notification, Admin
│   ├── middleware/          # JWT protect, RBAC authorizeRoles, Multer upload, error handler
│   ├── models/              # User, StudentProfile, Company, Job, Application, Interview, Notification
│   ├── routes/              # Express REST API routers
│   ├── uploads/resumes/     # Uploaded PDF resumes (authenticated download only)
│   ├── utils/               # Eligibility checker, token generator, notification helper, seed scripts
│   └── server.js
├── .gitignore
└── README.md
```

---

## Local Setup & Running

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB running locally (`mongodb://127.0.0.1:27017/campushire`) or MongoDB Atlas URI

### 1. Configure Environment Variables
Create `server/.env` based on `server/.env.example`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/campushire
JWT_SECRET=replace_with_a_strong_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
ADMIN_NAME=Placement Administrator
ADMIN_EMAIL=admin@campushire.edu
ADMIN_PASSWORD=Admin@123456
```

### 2. Install Dependencies
```bash
cd server
npm install

cd ../client
npm install
```
*(On Windows PowerShell with script execution restricted, use `npm.cmd` instead of `npm`.)*

### 3. Seed Admin & Sample Data
```bash
cd server
npm run seed:admin   # Seeds only the initial admin user
npm run seed:data    # Seeds admin, sample students, recruiters, companies, jobs, applications, interviews & notifications
```

### 4. Start Development Servers
Terminal 1 (Backend):
```bash
cd server
npm run dev
```

Terminal 2 (Frontend):
```bash
cd client
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Seeded Demo Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@campushire.edu` | `Admin@123456` |
| **Student** | `aarav.sharma@campushire.edu` | `Student@123` |
| **Student** | `priya.patel@campushire.edu` | `Student@123` |
| **Recruiter** | `hr@technova.com` | `Recruiter@123` |
| **Recruiter** | `talent@finbridge.io` | `Recruiter@123` |

---

## Primary API Endpoints

- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- **Student:** `GET /api/student/dashboard`, `GET /api/student/profile`, `PUT /api/student/profile`, `POST /api/student/resume`, `GET /api/student/resume/download`
- **Company / Recruiter:** `GET /api/company/dashboard`, `GET /api/company/me`, `PUT /api/company/me`
- **Jobs:** `GET /api/jobs`, `POST /api/jobs`, `GET /api/jobs/recruiter/mine`, `GET /api/jobs/:id`, `GET /api/jobs/:id/eligibility`, `PUT /api/jobs/:id`, `DELETE /api/jobs/:id`
- **Applications:** `POST /api/applications`, `GET /api/applications/mine`, `GET /api/applications/job/:jobId`, `PATCH /api/applications/:id/status`, `GET /api/applications/:id/resume`
- **Interviews:** `POST /api/interviews`, `GET /api/interviews/recruiter`, `GET /api/interviews/student`, `PATCH /api/interviews/:id`
- **Notifications:** `GET /api/notifications`, `PATCH /api/notifications/read-all`, `PATCH /api/notifications/:id/read`
- **Admin:** `GET /api/admin/dashboard`, `GET /api/admin/students`, `GET /api/admin/recruiters`, `GET /api/admin/companies`, `GET /api/admin/jobs`, `PATCH /api/admin/jobs/:id/approval`, `GET /api/admin/analytics`, `POST /api/admin/notifications/broadcast`

---

## Production Deployment Notes

1. **Frontend (`client/`):**
   - Set `VITE_API_URL=https://your-api-domain.com/api` in `client/.env`.
   - Run `npm run build` to generate static assets in `client/dist/`.
   - Deploy `client/dist/` to Vercel, Netlify, or serve via Nginx.
2. **Backend (`server/`):**
   - Provision MongoDB Atlas (`MONGO_URI`) and set a strong `JWT_SECRET`, `CLIENT_URL`, and `NODE_ENV=production`.
   - Run `npm run seed:admin` once on the production database.
   - Start the API with `npm start` behind a process manager (PM2) or container runtime.
   - For persistent resume storage across ephemeral cloud dynos, mount a persistent disk volume at `server/uploads`.
