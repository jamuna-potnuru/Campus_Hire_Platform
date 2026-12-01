import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';
import { formatDate } from '../../utils/constants';

const JobDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [coverNote, setCoverNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadJob = useCallback(async () => {
    try {
      const { data } = await api.get(`/jobs/${id}`);
      setJob(data.job);
    } catch (error) {
      showToast(error.response?.data?.message || 'Unable to load job details.', 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadJob();
  }, [loadJob]);

  const handleApply = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/applications', { jobId: job._id, coverNote });
      showToast('Application submitted successfully!', 'success');
      await loadJob();
    } catch (error) {
      showToast(error.response?.data?.message || 'Application submission failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loader text="Loading job details..." />;

  if (!job) {
    return (
      <div className="card">
        <h3>Job not found</h3>
        <Link to="/student/jobs" className="btn btn-outline">
          Back to Browse Jobs
        </Link>
      </div>
    );
  }

  const eligibility = job.eligibility || { isEligible: false, reasons: [] };

  return (
    <div>
      <div className="page-header">
        <div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ paddingLeft: 0, marginBottom: '0.35rem' }}
            onClick={() => navigate('/student/jobs')}
          >
            ← Back to Browse Jobs
          </button>
          <h2>{job.title}</h2>
          <p>
            {job.company?.name} • {job.location} • {job.jobType} •{' '}
            <strong>{job.salary}</strong>
          </p>
        </div>

        {job.hasApplied ? (
          <StatusBadge status={job.existingApplication?.status || 'Applied'} />
        ) : eligibility.isEligible ? (
          <span className="badge badge-success">Eligible to Apply</span>
        ) : (
          <span className="badge badge-danger">Not Eligible</span>
        )}
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="card">
            <h3 style={{ marginTop: 0, color: 'var(--navy-900)' }}>Role Description</h3>
            <p style={{ whiteSpace: 'pre-line', color: 'var(--slate-700)' }}>{job.description}</p>

            <h4 style={{ marginBottom: '0.5rem', color: 'var(--navy-900)' }}>Required Skills</h4>
            <div className="chip-list">
              {(job.skills || []).map((skill) => (
                <span key={skill} className="chip">
                  {skill}
                </span>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 style={{ marginTop: 0, color: 'var(--navy-900)' }}>
              Eligibility & Drive Criteria
            </h3>
            <div className="form-grid-2" style={{ fontSize: '0.92rem' }}>
              <div>
                <strong>Minimum CGPA:</strong> {job.minCgpa}
              </div>
              <div>
                <strong>Max Active Backlogs:</strong> {job.maxBacklogs}
              </div>
              <div>
                <strong>Openings:</strong> {job.openings}
              </div>
              <div>
                <strong>Application Deadline:</strong> {formatDate(job.deadline)}
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <strong>Eligible Branches:</strong>{' '}
                {job.eligibleBranches?.length ? job.eligibleBranches.join(', ') : 'All Branches'}
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <strong>Graduation Years:</strong>{' '}
                {job.eligibleGraduationYears?.length
                  ? job.eligibleGraduationYears.join(', ')
                  : 'All Years'}
              </div>
            </div>
          </div>

          {job.company && (
            <div className="card">
              <h3 style={{ marginTop: 0, color: 'var(--navy-900)' }}>
                About {job.company.name}
              </h3>
              <p style={{ color: 'var(--slate-600)', marginBottom: '0.5rem' }}>
                {job.company.description || 'No company description provided.'}
              </p>
              <div style={{ fontSize: '0.86rem', color: 'var(--slate-500)' }}>
                {job.company.industry} • {job.company.location}
                {job.company.website ? ` • ${job.company.website}` : ''}
              </div>
            </div>
          )}
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0, color: 'var(--navy-900)' }}>
            Smart Eligibility & Application
          </h3>

          {eligibility.isEligible ? (
            <div className="alert alert-success">
              <span>
                You meet all academic criteria (CGPA, branch, graduation year, and backlogs) for
                this role.
              </span>
            </div>
          ) : (
            <div className="alert alert-danger" style={{ display: 'block' }}>
              <strong>You are currently not eligible for this position:</strong>
              <ul style={{ margin: '0.5rem 0 0', paddingLeft: '1.2rem' }}>
                {(eligibility.reasons || []).map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
              {!eligibility.profileComplete && (
                <div style={{ marginTop: '0.75rem' }}>
                  <Link to="/student/profile" className="btn btn-primary btn-sm">
                    Update My Profile
                  </Link>
                </div>
              )}
            </div>
          )}

          {job.hasApplied ? (
            <div className="alert alert-info" style={{ display: 'block' }}>
              <strong>Application Submitted</strong>
              <p style={{ margin: '0.35rem 0 0.75rem' }}>
                Current Status: <strong>{job.existingApplication?.status}</strong>
              </p>
              <Link to="/student/applications" className="btn btn-primary btn-sm">
                Track My Application
              </Link>
            </div>
          ) : (
            <form onSubmit={handleApply}>
              <div className="form-group">
                <label htmlFor="cover-note" className="form-label">
                  Cover Note / Message to Recruiter (Optional)
                </label>
                <textarea
                  id="cover-note"
                  rows={4}
                  className="form-control"
                  placeholder="Highlight relevant projects, internships, or interest in this role..."
                  value={coverNote}
                  onChange={(e) => setCoverNote(e.target.value)}
                  disabled={!eligibility.isEligible}
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-block"
                disabled={!eligibility.isEligible || submitting}
              >
                {submitting ? 'Submitting Application...' : 'Submit Application'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default JobDetails;
