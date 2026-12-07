import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';
import { formatDate } from '../../utils/constants';

const PIPELINE_STEPS = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
];

const MyApplications = () => {
  const { socket } = useSocket();
  const { showToast } = useToast();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchApps = useCallback(async () => {
    try {
      const { data } = await api.get('/applications/mine');
      setApplications(data.applications || []);
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to load applications.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchApps();
  }, [fetchApps]);

  useEffect(() => {
    if (!socket) return undefined;
    const handleRefresh = () => fetchApps();
    socket.on('applications:updated', handleRefresh);
    socket.on('interviews:updated', handleRefresh);
    return () => {
      socket.off('applications:updated', handleRefresh);
      socket.off('interviews:updated', handleRefresh);
    };
  }, [socket, fetchApps]);

  if (loading) return <Loader text="Loading your applications..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>My Applications</h2>
          <p>Track real-time hiring progress across every campus placement drive.</p>
        </div>
        <Link to="/student/jobs" className="btn btn-outline">
          Browse More Jobs
        </Link>
      </div>

      {applications.length === 0 ? (
        <EmptyState
          title="No applications submitted yet"
          description="Check eligible campus opportunities and submit your first application."
          action={
            <Link to="/student/jobs" className="btn btn-primary">
              Browse Jobs
            </Link>
          }
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {applications.map((app) => {
            const isRejected = app.status === 'Rejected';
            const currentIndex = PIPELINE_STEPS.indexOf(app.status);

            return (
              <div key={app._id} className="card">
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '1rem',
                    marginBottom: '1rem',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--blue-600)' }}>
                      {app.job?.company?.name || 'Company'}
                    </div>
                    <h3 style={{ margin: '0.2rem 0 0.25rem', color: 'var(--navy-900)' }}>
                      {app.job?.title || 'Role'}
                    </h3>
                    <div style={{ fontSize: '0.85rem', color: 'var(--slate-500)' }}>
                      {app.job?.location} • {app.job?.salary} • Applied on{' '}
                      {formatDate(app.createdAt)}
                    </div>
                  </div>
                  <StatusBadge status={app.status} />
                </div>

                <div className="pipeline" style={{ marginBottom: '0.9rem' }}>
                  {PIPELINE_STEPS.map((step, idx) => {
                    let stepClass = 'pipeline-step';
                    if (!isRejected) {
                      if (idx < currentIndex) stepClass += ' completed';
                      else if (idx === currentIndex) stepClass += ' current';
                    }
                    return (
                      <span key={step} className={stepClass}>
                        {step}
                      </span>
                    );
                  })}
                  {isRejected && <span className="pipeline-step rejected">Rejected</span>}
                </div>

                {app.recruiterNotes && (
                  <div style={{ fontSize: '0.87rem', color: 'var(--slate-700)', background: 'var(--slate-50)', padding: '0.65rem 0.85rem', borderRadius: 'var(--radius-sm)', marginBottom: '0.75rem' }}>
                    <strong>Recruiter Note:</strong> {app.recruiterNotes}
                  </div>
                )}

                {app.interview && (
                  <div className="alert alert-info" style={{ marginBottom: 0 }}>
                    <div>
                      <strong>{app.interview.round}:</strong>{' '}
                      {formatDate(app.interview.scheduledDate)} at {app.interview.scheduledTime} (
                      {app.interview.mode}) — {app.interview.meetingDetails}
                    </div>
                    <Link to="/student/interviews" className="btn btn-outline btn-sm">
                      Interview Details
                    </Link>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyApplications;
