import { Link } from 'react-router-dom';

const AboutPage = () => (
  <section className="section">
    <div className="container">
      <div className="section-header" style={{ marginBottom: '2.5rem' }}>
        <span className="badge badge-navy" style={{ marginBottom: '0.75rem' }}>
          About CampusHire
        </span>
        <h2>Connecting Talent, Recruiters & Placement Offices</h2>
        <p>
          CampusHire is a full-stack campus placement management platform designed to bring
          clarity, speed, and fairness to university recruitment drives.
        </p>
      </div>

      <div className="grid-2" style={{ marginBottom: '2rem' }}>
        <div className="card">
          <h3 style={{ marginTop: 0, color: 'var(--navy-900)' }}>The Problem We Solve</h3>
          <p style={{ color: 'var(--slate-600)', marginBottom: 0 }}>
            Traditional campus placement processes rely on scattered forms, manual CGPA and
            backlog checks, email threads for interview schedules, and delayed status updates.
            CampusHire replaces manual overhead with automated eligibility verification and
            centralized role-based dashboards.
          </p>
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0, color: 'var(--navy-900)' }}>Role-Based Architecture</h3>
          <p style={{ color: 'var(--slate-600)', marginBottom: 0 }}>
            Every account operates within strict JWT-authenticated permissions: students manage
            their profiles and track applications, recruiters manage only their company jobs and
            applicants, and placement administrators oversee platform governance.
          </p>
        </div>
      </div>

      <div className="card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
        <div>
          <h3 style={{ margin: '0 0 0.25rem', color: 'var(--navy-900)' }}>
            Ready to participate in campus placements?
          </h3>
          <p style={{ margin: 0, color: 'var(--slate-600)' }}>
            Register as a Student or Recruiter to access your dedicated portal.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <Link to="/register" className="btn btn-primary">
            Register Now
          </Link>
          <Link to="/login" className="btn btn-outline">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  </section>
);

export default AboutPage;
