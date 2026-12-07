import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';
import { formatDate } from '../../utils/constants';

const RecruiterDashboard = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await api.get('/company/dashboard');
      setData(res.data);
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to load recruiter dashboard.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!socket) return undefined;
    const handleRefresh = () => loadDashboard();
    socket.on('recruiter:jobs-updated', handleRefresh);
    socket.on('applications:updated', handleRefresh);
    return () => {
      socket.off('recruiter:jobs-updated', handleRefresh);
      socket.off('applications:updated', handleRefresh);
    };
  }, [socket, loadDashboard]);

  if (loading) return <Loader text="Loading recruiter dashboard..." />;

  const stats = data?.stats || {};

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Welcome, {user?.name}</h2>
          <p>
            {data?.company
              ? `${data.company.name} • Manage job postings, applicants, and interviews.`
              : 'Set up your company profile to begin publishing campus placement drives.'}
          </p>
        </div>
        <Link to="/recruiter/jobs/new" className="btn btn-primary">
          + Post New Job
        </Link>
      </div>

      {!data?.hasCompanyProfile && (
        <div className="alert alert-warning">
          <span>
            <strong>Complete your Company Profile</strong> before posting campus job drives.
          </span>
          <Link to="/recruiter/company" className="btn btn-primary btn-sm">
            Setup Company Profile
          </Link>
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Jobs Posted</div>
          <div className="stat-value">{stats.totalJobs ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Approved Drives</div>
          <div className="stat-value">{stats.approvedJobs ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Applicants</div>
          <div className="stat-value">{stats.totalApplicants ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Shortlisted</div>
          <div className="stat-value">{stats.shortlisted ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Interviews Scheduled</div>
          <div className="stat-value">{stats.interviewsScheduled ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Candidates Selected</div>
          <div className="stat-value" style={{ color: 'var(--success-600)' }}>
            {stats.selected ?? 0}
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ margin: 0, color: 'var(--navy-900)' }}>Recent Job Postings</h3>
            <Link to="/recruiter/jobs" style={{ color: 'var(--blue-600)', fontSize: '0.88rem', fontWeight: 600 }}>
              Manage All →
            </Link>
          </div>
          {!data?.recentJobs?.length ? (
            <p style={{ color: 'var(--slate-500)', margin: 0 }}>No jobs posted yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {data.recentJobs.map((job) => (
                <div
                  key={job._id}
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
                    <div style={{ fontWeight: 600, color: 'var(--navy-900)' }}>{job.title}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--slate-500)' }}>
                      {job.location} • Deadline {formatDate(job.deadline)}
                    </div>
                  </div>
                  <StatusBadge status={job.approvalStatus} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ margin: 0, color: 'var(--navy-900)' }}>Recent Applicants</h3>
            <Link to="/recruiter/jobs" style={{ color: 'var(--blue-600)', fontSize: '0.88rem', fontWeight: 600 }}>
              Review Candidates →
            </Link>
          </div>
          {!data?.recentApplications?.length ? (
            <p style={{ color: 'var(--slate-500)', margin: 0 }}>No student applications yet.</p>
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
                      {app.student?.name}
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--slate-500)' }}>
                      {app.job?.title} • {formatDate(app.createdAt)}
                    </div>
                  </div>
                  <StatusBadge status={app.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RecruiterDashboard;
