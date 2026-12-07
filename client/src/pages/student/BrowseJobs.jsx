import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';
import { formatDate } from '../../utils/constants';

const FEATURED_COMPANIES = [
  'All',
  'Google',
  'Microsoft',
  'Amazon',
  'Databricks',
  'Stripe',
  'Coinbase',
  'Spotify',
];

const BrowseJobs = () => {
  const { socket, connected } = useSocket();
  const { showToast } = useToast();

  const [sourceTab, setSourceTab] = useState('all'); // 'all' | 'campus' | 'external'
  const [companyFilter, setCompanyFilter] = useState('All');
  const [campusJobs, setCampusJobs] = useState([]);
  const [externalJobs, setExternalJobs] = useState([]);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncingExternal, setSyncingExternal] = useState(false);

  const [filters, setFilters] = useState({
    search: '',
    location: '',
    jobType: '',
    eligibleOnly: false,
  });

  const fetchAllJobs = useCallback(
    async ({ forceExternal = false } = {}) => {
      if (forceExternal) {
        setSyncingExternal(true);
      } else {
        setLoading(true);
      }

      try {
        const campusParams = new URLSearchParams();
        if (filters.search.trim()) campusParams.set('search', filters.search.trim());
        if (filters.location.trim()) campusParams.set('location', filters.location.trim());
        if (filters.jobType) campusParams.set('jobType', filters.jobType);
        if (filters.eligibleOnly) campusParams.set('eligibleOnly', 'true');

        const extParams = new URLSearchParams();
        if (filters.search.trim()) extParams.set('search', filters.search.trim());
        if (filters.location.trim()) extParams.set('location', filters.location.trim());
        if (filters.jobType) extParams.set('jobType', filters.jobType);
        if (companyFilter !== 'All') extParams.set('company', companyFilter);
        if (forceExternal) extParams.set('refresh', 'true');

        const [campusRes, externalRes] = await Promise.allSettled([
          api.get(`/jobs?${campusParams.toString()}`),
          api.get(`/jobs/external?${extParams.toString()}`),
        ]);

        if (campusRes.status === 'fulfilled') {
          let list = campusRes.value.data.jobs || [];
          if (companyFilter !== 'All') {
            list = list.filter((j) =>
              (j.company?.name || '').toLowerCase().includes(companyFilter.toLowerCase())
            );
          }
          setCampusJobs(list);
        }

        if (externalRes.status === 'fulfilled') {
          setExternalJobs(externalRes.value.data.jobs || []);
          setLastSyncedAt(externalRes.value.data.lastSyncedAt || null);
        }

        if (forceExternal && externalRes.status === 'fulfilled') {
          showToast(
            `Synced ${externalRes.value.data.count || 0} live external job postings.`,
            'success'
          );
        }
      } catch (error) {
        showToast(error.response?.data?.message || 'Failed to fetch jobs.', 'error');
      } finally {
        setLoading(false);
        setSyncingExternal(false);
      }
    },
    [filters, companyFilter, showToast]
  );

  useEffect(() => {
    fetchAllJobs();
  }, [fetchAllJobs]);

  useEffect(() => {
    if (!socket) return undefined;
    const handleRefresh = () => fetchAllJobs();
    socket.on('jobs:updated', handleRefresh);
    socket.on('applications:updated', handleRefresh);
    socket.on('external-jobs:updated', handleRefresh);
    return () => {
      socket.off('jobs:updated', handleRefresh);
      socket.off('applications:updated', handleRefresh);
      socket.off('external-jobs:updated', handleRefresh);
    };
  }, [socket, fetchAllJobs]);

  const showCampus = sourceTab === 'all' || sourceTab === 'campus';
  const showExternal = (sourceTab === 'all' || sourceTab === 'external') && !filters.eligibleOnly;

  const displayedCampus = showCampus ? campusJobs : [];
  const displayedExternal = showExternal ? externalJobs : [];
  const totalDisplayed = displayedCampus.length + displayedExternal.length;

  return (
    <div>
      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0 }}>Browse Jobs &amp; Live Tech Internships</h2>
            <span className={`badge ${connected ? 'badge-success' : 'badge-warning'}`}>
              {connected ? '● Real-Time Feed' : '○ Connecting'}
            </span>
          </div>
          <p style={{ marginTop: '0.25rem' }}>
            On-campus placement drives with automatic eligibility checking plus live external
            openings from Google, Microsoft, Amazon, and top tech companies.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          {lastSyncedAt && (
            <span style={{ fontSize: '0.8rem', color: 'var(--slate-500)' }}>
              Synced {new Date(lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={syncingExternal}
            onClick={() => fetchAllJobs({ forceExternal: true })}
          >
            {syncingExternal ? 'Syncing Live Feed...' : '↻ Sync Live Jobs'}
          </button>
        </div>
      </div>

      {/* Source Switcher */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.85rem' }}>
        <button
          type="button"
          className={`btn btn-sm ${sourceTab === 'all' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setSourceTab('all')}
        >
          All Opportunities ({campusJobs.length + (filters.eligibleOnly ? 0 : externalJobs.length)})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${sourceTab === 'campus' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setSourceTab('campus')}
        >
          Campus Drives ({campusJobs.length})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${sourceTab === 'external' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => {
            setSourceTab('external');
            if (filters.eligibleOnly) {
              setFilters((p) => ({ ...p, eligibleOnly: false }));
            }
          }}
        >
          Live External Feed ({externalJobs.length})
        </button>
      </div>

      {/* Featured Tech Company Quick Pills */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '1rem' }}>
        {FEATURED_COMPANIES.map((company) => (
          <button
            key={company}
            type="button"
            className={`btn btn-sm ${companyFilter === company ? 'btn-accent' : 'btn-ghost'}`}
            style={{
              border: '1px solid var(--slate-200)',
              borderRadius: '999px',
              padding: '0.3rem 0.85rem',
            }}
            onClick={() => setCompanyFilter(company)}
          >
            {company}
          </button>
        ))}
      </div>

      <div className="filter-bar">
        <input
          type="text"
          className="form-control"
          placeholder="Search by role, company (e.g. Google, Microsoft, Amazon), or skill..."
          value={filters.search}
          onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
        />
        <input
          type="text"
          className="form-control"
          placeholder="Filter by location..."
          value={filters.location}
          onChange={(e) => setFilters((prev) => ({ ...prev, location: e.target.value }))}
        />
        <select
          className="form-control"
          style={{ maxWidth: '190px' }}
          value={filters.jobType}
          onChange={(e) => setFilters((prev) => ({ ...prev, jobType: e.target.value }))}
        >
          <option value="">All Job Types</option>
          <option value="Full-time">Full-time</option>
          <option value="Internship">Internship</option>
          <option value="Internship + PPO">Internship + PPO</option>
        </select>

        <label className="checkbox-item" style={{ background: 'var(--slate-50)' }}>
          <input
            type="checkbox"
            checked={filters.eligibleOnly}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, eligibleOnly: e.target.checked }))
            }
          />
          <span>Eligible Campus Only</span>
        </label>
      </div>

      {loading ? (
        <Loader text="Fetching campus drives and live external postings..." />
      ) : totalDisplayed === 0 ? (
        <EmptyState
          title="No matching job postings found"
          description="Try clearing your filters or click Sync Live Jobs to refresh external company feeds."
          action={
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                setFilters({ search: '', location: '', jobType: '', eligibleOnly: false });
                setCompanyFilter('All');
                setSourceTab('all');
              }}
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
          {displayedCampus.length > 0 && (
            <section>
              <h3 style={{ margin: '0 0 0.9rem', color: 'var(--navy-900)' }}>
                Campus Placement Drives ({displayedCampus.length})
              </h3>
              <div className="grid-2">
                {displayedCampus.map((job) => {
                  const eligible = job.eligibility?.isEligible;
                  return (
                    <article
                      key={job._id}
                      className="card"
                      style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}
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
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--blue-600)' }}>
                              {job.company?.name || 'Partner Company'}
                            </span>
                            <span className="badge badge-navy">Campus Drive</span>
                          </div>
                          <h3 style={{ margin: '0.2rem 0 0', color: 'var(--navy-900)' }}>
                            {job.title}
                          </h3>
                        </div>

                        {job.hasApplied ? (
                          <StatusBadge status={job.applicationStatus || 'Applied'} />
                        ) : eligible ? (
                          <span className="badge badge-success">Eligible</span>
                        ) : (
                          <span className="badge badge-danger">Not Eligible</span>
                        )}
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '0.9rem',
                          fontSize: '0.86rem',
                          color: 'var(--slate-600)',
                        }}
                      >
                        <span>{job.location}</span>
                        <span>•</span>
                        <span>{job.jobType}</span>
                        <span>•</span>
                        <strong style={{ color: 'var(--navy-900)' }}>{job.salary}</strong>
                      </div>

                      <div className="chip-list">
                        {(job.skills || []).slice(0, 5).map((skill) => (
                          <span key={skill} className="chip">
                            {skill}
                          </span>
                        ))}
                      </div>

                      <div style={{ fontSize: '0.83rem', color: 'var(--slate-500)' }}>
                        Min CGPA: <strong>{job.minCgpa}</strong> • Max Backlogs:{' '}
                        <strong>{job.maxBacklogs}</strong> • Deadline:{' '}
                        <strong>{formatDate(job.deadline)}</strong>
                      </div>

                      {!eligible && job.eligibility?.reasons?.length > 0 && (
                        <div
                          style={{
                            fontSize: '0.82rem',
                            color: 'var(--danger-600)',
                            background: 'var(--danger-100)',
                            padding: '0.55rem 0.75rem',
                            borderRadius: 'var(--radius-sm)',
                          }}
                        >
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
                        }}
                      >
                        <span style={{ fontSize: '0.82rem', color: 'var(--slate-500)' }}>
                          {job.openings} opening{job.openings > 1 ? 's' : ''}
                        </span>
                        <Link to={`/student/jobs/${job._id}`} className="btn btn-primary btn-sm">
                          View Details &amp; Apply
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {displayedExternal.length > 0 && (
            <section>
              <h3 style={{ margin: '0 0 0.9rem', color: 'var(--navy-900)' }}>
                Live External Tech Jobs &amp; Internships ({displayedExternal.length})
              </h3>
              <div className="grid-2">
                {displayedExternal.map((job) => (
                  <article
                    key={job.id}
                    className="card"
                    style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}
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
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: '0.88rem', color: 'var(--blue-600)' }}>
                            {job.companyName}
                          </strong>
                          <span className="badge badge-info">{job.source}</span>
                        </div>
                        <h3 style={{ margin: '0.25rem 0 0', color: 'var(--navy-900)', fontSize: '1.08rem' }}>
                          {job.title}
                        </h3>
                      </div>

                      <span
                        className={`badge ${job.jobType === 'Internship' ? 'badge-purple' : 'badge-navy'}`}
                      >
                        {job.jobType}
                      </span>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '0.75rem',
                        fontSize: '0.85rem',
                        color: 'var(--slate-600)',
                      }}
                    >
                      <span>{job.location}</span>
                      {job.postedAt && (
                        <>
                          <span>•</span>
                          <span>Posted {formatDate(job.postedAt)}</span>
                        </>
                      )}
                    </div>

                    {job.skills?.length > 0 && (
                      <div className="chip-list">
                        {job.skills.slice(0, 4).map((skill) => (
                          <span key={skill} className="chip">
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}

                    <div
                      style={{
                        marginTop: 'auto',
                        paddingTop: '0.35rem',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span style={{ fontSize: '0.8rem', color: 'var(--slate-500)' }}>
                        Official Career Portal
                      </span>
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
            </section>
          )}
        </div>
      )}
    </div>
  );
};

export default BrowseJobs;
