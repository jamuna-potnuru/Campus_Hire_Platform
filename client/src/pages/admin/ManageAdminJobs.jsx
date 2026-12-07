import { useCallback, useEffect, useState } from 'react';
import ConfirmDialog from '../../components/ConfirmDialog';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';
import { formatDate } from '../../utils/constants';

const ManageAdminJobs = () => {
  const { socket } = useSocket();
  const { showToast } = useToast();
  const [jobs, setJobs] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [processing, setProcessing] = useState(false);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    try {
      const qs = statusFilter ? `?status=${statusFilter}` : '';
      const { data } = await api.get(`/admin/jobs${qs}`);
      setJobs(data.jobs || []);
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to load job postings.', 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, showToast]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  useEffect(() => {
    if (!socket) return undefined;
    const handleRefresh = () => loadJobs();
    socket.on('admin:jobs-updated', handleRefresh);
    return () => {
      socket.off('admin:jobs-updated', handleRefresh);
    };
  }, [socket, loadJobs]);

  const handleApproval = async (jobId, approvalStatus, reason = '') => {
    setProcessing(true);
    try {
      const { data } = await api.patch(`/admin/jobs/${jobId}/approval`, {
        approvalStatus,
        rejectionReason: reason,
      });
      setJobs((prev) =>
        prev.map((j) =>
          j._id === jobId
            ? { ...j, approvalStatus: data.job.approvalStatus, rejectionReason: data.job.rejectionReason }
            : j
        )
      );
      showToast(data.message, 'success');
      setRejectTarget(null);
      setRejectionReason('');
    } catch (error) {
      showToast(error.response?.data?.message || 'Could not update approval status.', 'error');
    } finally {
      setProcessing(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setProcessing(true);
    try {
      await api.delete(`/admin/jobs/${deleteTarget._id}`);
      setJobs((prev) => prev.filter((j) => j._id !== deleteTarget._id));
      showToast('Job posting removed.', 'success');
      setDeleteTarget(null);
    } catch (error) {
      showToast(error.response?.data?.message || 'Could not delete job posting.', 'error');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Manage & Approve Job Postings</h2>
          <p>Only approved jobs become visible to students for eligibility checks and applications.</p>
        </div>
      </div>

      <div className="filter-bar">
        <select
          className="form-control"
          style={{ maxWidth: '240px' }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending Approval</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {loading ? (
        <Loader text="Loading job postings..." />
      ) : jobs.length === 0 ? (
        <EmptyState
          title="No job postings found"
          description="No job drives match the selected approval filter."
        />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Role & Company</th>
                <th>Eligibility</th>
                <th>Salary & Deadline</th>
                <th>Applicants</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => (
                <tr key={job._id}>
                  <td>
                    <div style={{ fontWeight: 700, color: 'var(--navy-900)' }}>{job.title}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--slate-500)' }}>
                      {job.company?.name} • {job.location}
                    </div>
                  </td>
                  <td style={{ fontSize: '0.83rem' }}>
                    CGPA ≥ {job.minCgpa} • Backlogs ≤ {job.maxBacklogs}
                  </td>
                  <td>
                    <div>{job.salary}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--slate-500)' }}>
                      Due {formatDate(job.deadline)}
                    </div>
                  </td>
                  <td>{job.applicantCount || 0}</td>
                  <td>
                    <StatusBadge status={job.approvalStatus} />
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                      {job.approvalStatus !== 'approved' && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={processing}
                          onClick={() => handleApproval(job._id, 'approved')}
                        >
                          Approve
                        </button>
                      )}
                      {job.approvalStatus !== 'rejected' && (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          disabled={processing}
                          onClick={() => {
                            setRejectTarget(job);
                            setRejectionReason('');
                          }}
                        >
                          Reject
                        </button>
                      )}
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

      {rejectTarget && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card" style={{ maxWidth: '460px' }}>
            <div className="modal-header">
              <h3 style={{ margin: 0, color: 'var(--navy-900)' }}>Reject Job Posting</h3>
              <button
                type="button"
                className="modal-close"
                onClick={() => setRejectTarget(null)}
              >
                ×
              </button>
            </div>
            <p style={{ color: 'var(--slate-600)', marginTop: 0 }}>
              Provide an optional reason for rejecting <strong>{rejectTarget.title}</strong>.
            </p>
            <div className="form-group">
              <label className="form-label">Rejection Reason</label>
              <textarea
                rows={3}
                className="form-control"
                placeholder="e.g. Please clarify compensation breakdown or branch criteria."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setRejectTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={processing}
                onClick={() => handleApproval(rejectTarget._id, 'rejected', rejectionReason)}
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Job Posting"
        message={`Permanently delete "${deleteTarget?.title}" and all associated applications?`}
        confirmLabel="Delete Job"
        loading={processing}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default ManageAdminJobs;
