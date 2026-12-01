import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ConfirmDialog from '../../components/ConfirmDialog';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';
import { formatDate } from '../../utils/constants';

const ManageJobs = () => {
  const { showToast } = useToast();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchJobs = useCallback(async () => {
    try {
      const { data } = await api.get('/jobs/recruiter/mine');
      setJobs(data.jobs || []);
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to load your job postings.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/jobs/${deleteTarget._id}`);
      setJobs((prev) => prev.filter((j) => j._id !== deleteTarget._id));
      showToast('Job posting deleted.', 'success');
      setDeleteTarget(null);
    } catch (error) {
      showToast(error.response?.data?.message || 'Could not delete job posting.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <Loader text="Loading your job postings..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Manage Job Postings</h2>
          <p>Review approval status, inspect applicants, or update your campus drives.</p>
        </div>
        <Link to="/recruiter/jobs/new" className="btn btn-primary">
          + Create Job
        </Link>
      </div>

      {jobs.length === 0 ? (
        <EmptyState
          title="No job postings yet"
          description="Create your first campus job posting to start receiving eligible student applications."
          action={
            <Link to="/recruiter/jobs/new" className="btn btn-primary">
              Create Job Posting
            </Link>
          }
        />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Job Role</th>
                <th>Location & Salary</th>
                <th>Criteria</th>
                <th>Deadline</th>
                <th>Approval</th>
                <th>Applicants</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => (
                <tr key={job._id}>
                  <td>
                    <div style={{ fontWeight: 700, color: 'var(--navy-900)' }}>{job.title}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--slate-500)' }}>{job.jobType}</div>
                  </td>
                  <td>
                    <div>{job.location}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--slate-500)' }}>{job.salary}</div>
                  </td>
                  <td style={{ fontSize: '0.83rem' }}>
                    CGPA ≥ {job.minCgpa} • Backlogs ≤ {job.maxBacklogs}
                  </td>
                  <td>{formatDate(job.deadline)}</td>
                  <td>
                    <StatusBadge status={job.approvalStatus} />
                    {job.approvalStatus === 'rejected' && job.rejectionReason && (
                      <div style={{ fontSize: '0.76rem', color: 'var(--danger-600)', marginTop: '0.2rem' }}>
                        {job.rejectionReason}
                      </div>
                    )}
                  </td>
                  <td>
                    <Link
                      to={`/recruiter/jobs/${job._id}/applicants`}
                      className="btn btn-outline btn-sm"
                    >
                      Applicants ({job.applicantCount || 0})
                    </Link>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.45rem' }}>
                      <Link
                        to={`/recruiter/jobs/${job._id}/edit`}
                        className="btn btn-ghost btn-sm"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ color: 'var(--danger-600)' }}
                        onClick={() => setDeleteTarget(job)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Job Posting"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? All associated applications and interviews will also be removed.`}
        confirmLabel="Delete Job"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default ManageJobs;
