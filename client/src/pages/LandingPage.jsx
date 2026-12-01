import { Link } from 'react-router-dom';
import { getDashboardPathByRole, useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    title: 'Smart Eligibility Checker',
    description:
      'Automatically validates student CGPA, academic branch, graduation year, and backlog criteria against every job drive.',
    tag: 'Automation',
  },
  {
    title: 'Real-Time Application Tracking',
    description:
      'Follow every stage from Applied and Under Review through Shortlisted, Interview Scheduled, and Final Selection.',
    tag: 'Transparency',
  },
  {
    title: 'Centralized Interview Scheduler',
    description:
      'Recruiters schedule virtual or on-campus interviews with date, time, and meeting details synced directly to students.',
    tag: 'Coordination',
  },
  {
    title: 'Verified PDF Resume Vault',
    description:
      'Students upload and update PDF resumes securely while recruiters review applicant profiles and download resumes in one click.',
    tag: 'Security',
  },
  {
    title: 'Placement Cell Governance',
    description:
      'Administrators approve company job postings, oversee student and recruiter accounts, and track campus hiring drives.',
    tag: 'Control',
  },
  {
    title: 'Live Placement Analytics',
    description:
      'Interactive charts visualize applications, shortlists, selections, and company-wise hiring outcomes.',
    tag: 'Insights',
  },
];

const LandingPage = () => {
  const { isAuthenticated, user } = useAuth();

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="hero-eyebrow">Smart Campus Placement Management System</span>
            <h1>Streamline Campus Hiring for Students, Recruiters & Placement Cells</h1>
            <p>
              CampusHire unifies student profiles, automated eligibility verification, recruiter
              job drives, interview scheduling, and placement analytics into one secure platform.
            </p>
            <div className="hero-cta">
              {isAuthenticated && user ? (
                <Link to={getDashboardPathByRole(user.role)} className="btn btn-accent btn-lg">
                  Open {user.role.charAt(0).toUpperCase() + user.role.slice(1)} Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/register" className="btn btn-accent btn-lg">
                    Create Free Account
                  </Link>
                  <Link
                    to="/login"
                    className="btn btn-outline btn-lg"
                    style={{
                      background: 'rgba(255,255,255,0.1)',
                      color: '#fff',
                      borderColor: 'rgba(255,255,255,0.28)',
                    }}
                  >
                    Sign In
                  </Link>
                </>
              )}
              <Link
                to="/about"
                className="btn btn-ghost btn-lg"
                style={{ color: '#dbeafe' }}
              >
                Learn More →
              </Link>
            </div>
          </div>

          <div className="hero-preview" aria-label="Placement workflow overview">
            <div className="hero-preview-item">
              <div>
                <div style={{ fontWeight: 700, color: 'var(--navy-900)' }}>Student Portal</div>
                <div style={{ fontSize: '0.84rem', color: 'var(--slate-500)' }}>
                  Academic profile, PDF resume, instant eligibility check & status tracking
                </div>
              </div>
              <span className="badge badge-navy">Students</span>
            </div>
            <div className="hero-preview-item">
              <div>
                <div style={{ fontWeight: 700, color: 'var(--navy-900)' }}>Recruiter Portal</div>
                <div style={{ fontSize: '0.84rem', color: 'var(--slate-500)' }}>
                  Publish drives, shortlist talent, download resumes & schedule interviews
                </div>
              </div>
              <span className="badge badge-success">Recruiters</span>
            </div>
            <div className="hero-preview-item">
              <div>
                <div style={{ fontWeight: 700, color: 'var(--navy-900)' }}>Admin Command Center</div>
                <div style={{ fontSize: '0.84rem', color: 'var(--slate-500)' }}>
                  Approve postings, manage accounts & monitor placement analytics
                </div>
              </div>
              <span className="badge badge-warning">Placement Cell</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-header">
            <h2>Built for Modern University Placements</h2>
            <p>
              Eliminate spreadsheets, missed emails, and manual eligibility checks with role-based
              workflows tailored to every stakeholder.
            </p>
          </div>

          <div className="grid-3">
            {FEATURES.map((feature) => (
              <article key={feature.title} className="card">
                <span className="badge badge-navy" style={{ marginBottom: '0.85rem' }}>
                  {feature.tag}
                </span>
                <h3
                  style={{
                    margin: '0 0 0.55rem',
                    fontSize: '1.12rem',
                    color: 'var(--navy-900)',
                  }}
                >
                  {feature.title}
                </h3>
                <p style={{ margin: 0, color: 'var(--slate-600)', fontSize: '0.93rem' }}>
                  {feature.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ background: 'var(--white)', borderTop: '1px solid var(--slate-200)' }}>
        <div className="container">
          <div className="section-header">
            <h2>How CampusHire Works</h2>
            <p>A transparent, structured hiring lifecycle from registration to offer selection.</p>
          </div>

          <div className="grid-3">
            <div className="card">
              <div className="feature-icon">1</div>
              <h3 style={{ margin: '0 0 0.5rem', color: 'var(--navy-900)' }}>
                Build Verified Profiles
              </h3>
              <p style={{ margin: 0, color: 'var(--slate-600)', fontSize: '0.92rem' }}>
                Students enter academic credentials and upload PDF resumes while recruiters set up
                company profiles and job eligibility rules.
              </p>
            </div>
            <div className="card">
              <div className="feature-icon">2</div>
              <h3 style={{ margin: '0 0 0.5rem', color: 'var(--navy-900)' }}>
                Approve & Apply Smartly
              </h3>
              <p style={{ margin: 0, color: 'var(--slate-600)', fontSize: '0.92rem' }}>
                Placement admins review and approve job postings. Students immediately see which
                roles they qualify for and apply without duplicates.
              </p>
            </div>
            <div className="card">
              <div className="feature-icon">3</div>
              <h3 style={{ margin: '0 0 0.5rem', color: 'var(--navy-900)' }}>
                Shortlist, Interview & Select
              </h3>
              <p style={{ margin: 0, color: 'var(--slate-600)', fontSize: '0.92rem' }}>
                Recruiters update candidate stages, schedule interviews, and trigger real-time
                notifications while admins track campus analytics.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default LandingPage;
