import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';
import { formatDate } from '../../utils/constants';

const StudentDashboard = () => {
  const { user } = useAuth();
  const { socket, connected } = useSocket();
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [externalPreview, setExternalPreview] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(
    async (silent = false) => {
      try {
        const [dashRes, extRes] = await Promise.allSettled([
          api.get('/student/dashboard'),
          api.get('/jobs/external'),
        ]);
        if (dashRes.status === 'fulfilled') {
          setData(dashRes.value.data);
        } else if (!silent) {
          showToast(
            dashRes.reason?.response?.data?.message || 'Failed to load dashboard.',
            'error'
          );
        }
        if (extRes.status === 'fulfilled') {
          setExternalPreview((extRes.value.data.jobs || []).slice(0, 6));
        }
      } catch (error) {
        if (!silent) {
          showToast(error.response?.data?.message || 'Failed to load dashboard.', 'error');
        }
      } finally {
        setLoading(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!socket) return undefined;

    const handleJobsUpdate = (payload) => {
      loadDashboard(true);
      if (payload?.action === 'approved' && payload?.title) {
        showToast(
          `New job live: ${payload.title}${payload.companyName ? ` at ${payload.companyName}` : ''}`,
          'info'
        );
      }
    };

    const handleRefresh = () => loadDashboard(true);

    socket.on('jobs:updated', handleJobsUpdate);
    socket.on('applications:updated', handleRefresh);
    socket.on('interviews:updated', handleRefresh);
    socket.on('external-jobs:updated', handleRefresh);

    return () => {
      socket.off('jobs:updated', handleJobsUpdate);
      socket.off('applications:updated', handleRefresh);
      socket.off('interviews:updated', handleRefresh);
      socket.off('external-jobs:updated', handleRefresh);
    };
  }, [socket, loadDashboard, showToast]);

  if (loading) return <Loader text="Loading your placement dashboard..." />;

  const stats = data?.stats || {};
  const openJobs = data?.openJobs || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0 }}>Welcome, {user?.name}</h2>
            <span
              className={`badge ${connected ? 'badge-success' : 'badge-warning'}`}
              title={connected ? 'Real-time updates active' : 'Reconnecting live updates'}
            >
              {connected ? '● Live Sync' : '○ Connecting'}
            </span>
          </div>
          <p style={{ marginTop: '0.25rem' }}>
            Explore live campus job openings from companies, track applications, and view interviews.
          </p>
        </div>
        <Link to="/student/jobs" className="btn btn-primary">
          Filter &amp; Search Jobs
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

      {/* Live Approved Company Job Openings */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1rem',
            flexWrap: 'wrap',
            gap: '0.5rem',
          }}
        >
          <div>
            <h3 style={{ margin: 0, color: 'var(--navy-900)' }}>
              Live Campus Job Openings ({openJobs.length})
            </h3>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.86rem', color: 'var(--slate-500)' }}>
              Approved company drives appear here automatically in real time.
            </p>
          </div>
          <Link
            to="/student/jobs"
            style={{ color: 'var(--blue-600)', fontSize: '0.88rem', fontWeight: 600 }}
          >
            Browse All with Filters →
          </Link>
        </div>

        {openJobs.length === 0 ? (
          <p style={{ color: 'var(--slate-500)', margin: 0 }}>
            No approved company jobs are open yet. New postings will appear here live as soon as
            the placement cell approves them.
          </p>
        ) : (
          <div className="grid-2">
            {openJobs.map((job) => {
              const eligible = job.eligibility?.isEligible;
              return (
                <article
                  key={job._id}
                  style={{
                    border: '1px solid var(--slate-200)',
                    borderRadius: 'var(--radius-md)',
                    padding: '1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.6rem',
                    background: 'var(--slate-50)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '0.75rem',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--blue-600)' }}>
                        {job.company?.name || 'Partner Company'}
                      </div>
                      <h4 style={{ margin: '0.15rem 0 0', color: 'var(--navy-900)', fontSize: '1.02rem' }}>
                        {job.title}
                      </h4>
                    </div>

                    {job.hasApplied ? (
                      <StatusBadge status={job.applicationStatus || 'Applied'} />
                    ) : eligible ? (
                      <span className="badge badge-success">Eligible</span>
                    ) : (
                      <span className="badge badge-danger">Not Eligible</span>
                    )}
                  </div>

                  <div style={{ fontSize: '0.85rem', color: 'var(--slate-600)', display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
                    <span>{job.location}</span>
                    <span>•</span>
                    <span>{job.jobType}</span>
                    <span>•</span>
                    <strong style={{ color: 'var(--navy-900)' }}>{job.salary}</strong>
                  </div>

                  {job.skills?.length > 0 && (
                    <div className="chip-list">
                      {job.skills.slice(0, 4).map((skill) => (
                        <span key={skill} className="chip" style={{ background: 'var(--white)' }}>
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}

                  {!eligible && job.eligibility?.reasons?.length > 0 && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--danger-600)' }}>
                      {job.eligibility.reasons[0]}
                    </div>
                  )}

                  <div
                    style={{
                      marginTop: 'auto',
                      paddingTop: '0.35rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '0.82rem',
                      color: 'var(--slate-500)',
                    }}
                  >
                    <span>Deadline: {formatDate(job.deadline)}</span>
                    <Link to={`/student/jobs/${job._id}`} className="btn btn-primary btn-sm">
                      {job.hasApplied ? 'View Application' : 'View & Apply'}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Live External Tech Internships & Jobs */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1rem',
            flexWrap: 'wrap',
            gap: '0.5rem',
          }}
        >
          <div>
            <h3 style={{ margin: 0, color: 'var(--navy-900)' }}>
              Live External Tech Internships &amp; Jobs
            </h3>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.86rem', color: 'var(--slate-500)' }}>
              Real-time postings fetched dynamically from Google, Microsoft, Amazon, and top tech
              career boards.
            </p>
          </div>
          <Link
            to="/student/jobs"
            style={{ color: 'var(--blue-600)', fontSize: '0.88rem', fontWeight: 600 }}
          >
            View All External Jobs →
          </Link>
        </div>

        {externalPreview.length === 0 ? (
          <p style={{ color: 'var(--slate-500)', margin: 0 }}>
            Syncing live external job feeds... Open Browse Jobs to manually refresh or filter.
          </p>
        ) : (
          <div className="grid-2">
            {externalPreview.map((job) => (
              <article
                key={job.id}
                style={{
                  border: '1px solid var(--slate-200)',
                  borderRadius: 'var(--radius-md)',
                  padding: '1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem',
                  background: 'var(--white)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '0.6rem',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.84rem', color: 'var(--blue-600)' }}>
                        {job.companyName}
                      </strong>
                      <span className="badge badge-info">{job.source}</span>
                    </div>
                    <h4 style={{ margin: '0.2rem 0 0', color: 'var(--navy-900)', fontSize: '1rem' }}>
                      {job.title}
                    </h4>
                  </div>
                  <span
                    className={`badge ${job.jobType === 'Internship' ? 'badge-purple' : 'badge-navy'}`}
                  >
                    {job.jobType}
                  </span>
                </div>

                <div style={{ fontSize: '0.83rem', color: 'var(--slate-600)' }}>
                  {job.location}
                </div>

                <div
                  style={{
                    marginTop: 'auto',
                    paddingTop: '0.35rem',
                    display: 'flex',
                    justifyContent: 'flex-end',
                  }}
                >
                  <a
                    href={job.applyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-accent btn-sm"
                  >
                    Apply on Company Site ↗
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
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
              You haven&apos;t applied to any jobs yet. Explore open roles above to get started.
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
