import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';
import { formatDate } from '../../utils/constants';

const BrowseJobs = () => {
  const { showToast } = useToast();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    location: '',
    jobType: '',
    eligibleOnly: false,
  });

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.search.trim()) params.set('search', filters.search.trim());
      if (filters.location.trim()) params.set('location', filters.location.trim());
      if (filters.jobType) params.set('jobType', filters.jobType);
      if (filters.eligibleOnly) params.set('eligibleOnly', 'true');

      const { data } = await api.get(`/jobs?${params.toString()}`);
      setJobs(data.jobs || []);
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to fetch jobs.', 'error');
    } finally {
      setLoading(false);
    }
  }, [filters, showToast]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Browse Campus Opportunities</h2>
          <p>
            Search approved job postings and see automatic eligibility status based on your
            academic profile.
          </p>
        </div>
      </div>

      <div className="filter-bar">
        <input
          type="text"
          className="form-control"
          placeholder="Search by role, company, or skill..."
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
          <span>Eligible Only</span>
        </label>
      </div>

      {loading ? (
        <Loader text="Checking approved jobs and eligibility..." />
      ) : jobs.length === 0 ? (
        <EmptyState
          title="No matching job postings found"
          description="Try clearing your search filters or complete your profile to check eligibility for more drives."
          action={
            <button
              type="button"
              className="btn btn-outline"
              onClick={() =>
                setFilters({ search: '', location: '', jobType: '', eligibleOnly: false })
              }
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid-2">
          {jobs.map((job) => {
            const eligible = job.eligibility?.isEligible;
            return (
              <article key={job._id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                  <div>
                    <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--blue-600)' }}>
                      {job.company?.name || 'Partner Company'}
                    </div>
                    <h3 style={{ margin: '0.2rem 0 0', color: 'var(--navy-900)' }}>{job.title}</h3>
                  </div>

                  {job.hasApplied ? (
                    <StatusBadge status={job.applicationStatus || 'Applied'} />
                  ) : eligible ? (
                    <span className="badge badge-success">Eligible</span>
                  ) : (
                    <span className="badge badge-danger">Not Eligible</span>
                  )}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.9rem', fontSize: '0.86rem', color: 'var(--slate-600)' }}>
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
                  <div style={{ fontSize: '0.82rem', color: 'var(--danger-600)', background: 'var(--danger-100)', padding: '0.55rem 0.75rem', borderRadius: 'var(--radius-sm)' }}>
                    {job.eligibility.reasons[0]}
                  </div>
                )}

                <div style={{ marginTop: 'auto', paddingTop: '0.35rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.82rem', color: 'var(--slate-500)' }}>
                    {job.openings} opening{job.openings > 1 ? 's' : ''}
                  </span>
                  <Link to={`/student/jobs/${job._id}`} className="btn btn-primary btn-sm">
                    View Details & Apply
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default BrowseJobs;
