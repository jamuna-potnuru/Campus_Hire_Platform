import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';
import { formatDate } from '../../utils/constants';

const StudentDashboard = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const res = await api.get('/student/dashboard');
        setData(res.data);
      } catch (error) {
        showToast(error.response?.data?.message || 'Failed to load dashboard.', 'error');
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, [showToast]);

  if (loading) return <Loader text="Loading your placement dashboard..." />;

  const stats = data?.stats || {};

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Welcome, {user?.name}</h2>
          <p>Track your eligibility, applications, and upcoming campus interviews.</p>
        </div>
        <Link to="/student/jobs" className="btn btn-primary">
          Browse Open Jobs
        </Link>
      </div>

      {!stats.profileCompleted && (
        <div className="alert alert-warning">
          <span>
            <strong>Complete your academic profile</strong> to unlock automatic eligibility checking
            and job applications.
          </span>
          <Link to="/student/profile" className="btn btn-primary btn-sm">
            Complete Profile
          </Link>
        </div>
      )}

      {stats.profileCompleted && !stats.hasResume && (
        <div className="alert alert-info">
          <span>
            <strong>Upload your PDF resume</strong> so recruiters can review and download it when
            you apply.
          </span>
          <Link to="/student/profile" className="btn btn-outline btn-sm">
            Upload Resume
          </Link>
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Eligible Jobs</div>
          <div className="stat-value">
            {stats.eligibleJobsCount ?? 0}
            <span style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--slate-500)' }}>
              {' '}
              / {stats.totalOpenJobs ?? 0}
            </span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Applications Sent</div>
          <div className="stat-value">{stats.totalApplications ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Shortlisted</div>
          <div className="stat-value">{stats.shortlisted ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Interviews</div>
          <div className="stat-value">{stats.interviewsScheduled ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Offers Selected</div>
          <div className="stat-value" style={{ color: 'var(--success-600)' }}>
            {stats.selected ?? 0}
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1rem',
            }}
          >
            <h3 style={{ margin: 0, color: 'var(--navy-900)' }}>Recent Applications</h3>
            <Link to="/student/applications" style={{ color: 'var(--blue-600)', fontSize: '0.88rem', fontWeight: 600 }}>
              View All →
            </Link>
          </div>

          {!data?.recentApplications?.length ? (
            <p style={{ color: 'var(--slate-500)', margin: 0 }}>
              You haven&apos;t applied to any jobs yet. Explore open roles to get started.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {data.recentApplications.map((app) => (
                <div
                  key={app._id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.75rem',
                    border: '1px solid var(--slate-200)',
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, color: 'var(--navy-900)' }}>
                      {app.job?.title || 'Job Role'}
                    </div>
                    <div style={{ fontSize: '0.83rem', color: 'var(--slate-500)' }}>
                      {app.job?.company?.name || 'Company'} • Applied {formatDate(app.createdAt)}
                    </div>
                  </div>
                  <StatusBadge status={app.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1rem',
            }}
          >
            <h3 style={{ margin: 0, color: 'var(--navy-900)' }}>Upcoming Interviews</h3>
            <Link to="/student/interviews" style={{ color: 'var(--blue-600)', fontSize: '0.88rem', fontWeight: 600 }}>
              Full Schedule →
            </Link>
          </div>

          {!data?.upcomingInterviews?.length ? (
            <p style={{ color: 'var(--slate-500)', margin: 0 }}>
              No upcoming interviews scheduled at the moment.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {data.upcomingInterviews.map((iv) => (
                <div
                  key={iv._id}
                  style={{
                    padding: '0.8rem',
                    border: '1px solid var(--slate-200)',
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <strong style={{ color: 'var(--navy-900)' }}>{iv.job?.title}</strong>
                    <StatusBadge status={iv.status} />
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--slate-600)', marginTop: '0.25rem' }}>
                    {iv.company?.name} • {iv.round}
                  </div>
                  <div style={{ fontSize: '0.83rem', color: 'var(--slate-500)', marginTop: '0.25rem' }}>
                    {formatDate(iv.scheduledDate)} at {iv.scheduledTime} ({iv.mode})
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
