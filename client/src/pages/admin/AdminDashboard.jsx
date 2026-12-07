import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';
import { formatDate } from '../../utils/constants';

const AdminDashboard = () => {
  const { socket } = useSocket();
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await api.get('/admin/dashboard');
      setData(res.data);
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to load admin dashboard.', 'error');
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
    socket.on('admin:jobs-updated', handleRefresh);
    socket.on('admin:dashboard-updated', handleRefresh);
    return () => {
      socket.off('admin:jobs-updated', handleRefresh);
      socket.off('admin:dashboard-updated', handleRefresh);
    };
  }, [socket, loadDashboard]);

  if (loading) return <Loader text="Loading placement command center..." />;

  const stats = data?.stats || {};

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Placement Administration Overview</h2>
          <p>Monitor platform users, company drives, pending approvals, and hiring outcomes.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.65rem' }}>
          <Link to="/admin/jobs" className="btn btn-primary">
            Review Job Postings
          </Link>
          <Link to="/admin/analytics" className="btn btn-outline">
            View Analytics
          </Link>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Students</div>
          <div className="stat-value">{stats.totalStudents ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Recruiters</div>
          <div className="stat-value">{stats.totalRecruiters ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Partner Companies</div>
          <div className="stat-value">{stats.totalCompanies ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Job Postings</div>
          <div className="stat-value">
            {stats.approvedJobs ?? 0}
            <span style={{ fontSize: '0.88rem', fontWeight: 500, color: 'var(--slate-500)' }}>
              {' '}
              / {stats.totalJobs ?? 0} approved
            </span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending Approvals</div>
          <div className="stat-value" style={{ color: 'var(--warning-600)' }}>
            {stats.pendingJobs ?? 0}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{stats.totalApplications ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Students Selected</div>
          <div className="stat-value" style={{ color: 'var(--success-600)' }}>
            {stats.selectedCount ?? 0}
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ margin: 0, color: 'var(--navy-900)' }}>Pending Job Approvals</h3>
            <Link to="/admin/jobs" style={{ color: 'var(--blue-600)', fontSize: '0.88rem', fontWeight: 600 }}>
              Manage All →
            </Link>
          </div>
          {!data?.recentPendingJobs?.length ? (
            <p style={{ color: 'var(--slate-500)', margin: 0 }}>
              All submitted job postings have been reviewed.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {data.recentPendingJobs.map((job) => (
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
                      {job.company?.name} • {formatDate(job.createdAt)}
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
            <h3 style={{ margin: 0, color: 'var(--navy-900)' }}>Recent Applications</h3>
            <Link to="/admin/analytics" style={{ color: 'var(--blue-600)', fontSize: '0.88rem', fontWeight: 600 }}>
              Analytics →
            </Link>
          </div>
          {!data?.recentApplications?.length ? (
            <p style={{ color: 'var(--slate-500)', margin: 0 }}>No applications recorded yet.</p>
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
                      {app.job?.title} ({app.job?.company?.name})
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

export default AdminDashboard;
