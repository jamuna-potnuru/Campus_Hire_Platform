import { useCallback, useEffect, useState } from 'react';
import ConfirmDialog from '../../components/ConfirmDialog';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';

const ManageRecruiters = () => {
  const { showToast } = useToast();
  const [recruiters, setRecruiters] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadRecruiters = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/recruiters');
      setRecruiters(data.recruiters || []);
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to load recruiters.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadRecruiters();
  }, [loadRecruiters]);

  const handleToggleStatus = async (rec) => {
    try {
      const { data } = await api.patch(`/admin/users/${rec._id}/toggle-status`);
      setRecruiters((prev) =>
        prev.map((r) => (r._id === rec._id ? { ...r, isActive: data.user.isActive } : r))
      );
      showToast(data.message, 'success');
    } catch (error) {
      showToast(error.response?.data?.message || 'Could not update status.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/admin/recruiters/${deleteTarget._id}`);
      setRecruiters((prev) => prev.filter((r) => r._id !== deleteTarget._id));
      showToast('Recruiter account deleted.', 'success');
      setDeleteTarget(null);
    } catch (error) {
      showToast(error.response?.data?.message || 'Could not delete recruiter.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const filtered = recruiters.filter((r) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      r.name.toLowerCase().includes(q) ||
      r.email.toLowerCase().includes(q) ||
      (r.company?.name || '').toLowerCase().includes(q)
    );
  });

  if (loading) return <Loader text="Loading recruiter accounts..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Manage Recruiters</h2>
          <p>Oversee campus recruiters, linked company profiles, and account access.</p>
        </div>
      </div>

      <div className="filter-bar">
        <input
          className="form-control"
          placeholder="Search recruiters by name, email, or company..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No recruiters found"
          description="No recruiter accounts match your search filter."
        />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Recruiter</th>
                <th>Company</th>
                <th>Jobs Posted</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((rec) => (
                <tr key={rec._id}>
                  <td>
                    <div style={{ fontWeight: 700, color: 'var(--navy-900)' }}>{rec.name}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--slate-500)' }}>{rec.email}</div>
                  </td>
                  <td>
                    {rec.company ? (
                      <>
                        <div style={{ fontWeight: 600 }}>{rec.company.name}</div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--slate-500)' }}>
                          {rec.company.location}
                        </div>
                      </>
                    ) : (
                      <span style={{ color: 'var(--slate-400)' }}>No company profile</span>
                    )}
                  </td>
                  <td>{rec.jobCount || 0}</td>
                  <td>
                    <span className={`badge ${rec.isActive ? 'badge-success' : 'badge-danger'}`}>
                      {rec.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.45rem' }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => handleToggleStatus(rec)}
                      >
                        {rec.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ color: 'var(--danger-600)' }}
                        onClick={() => setDeleteTarget(rec)}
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
        title="Delete Recruiter Account"
        message={`Permanently delete "${deleteTarget?.name}" along with their company profile, job postings, and related applications?`}
        confirmLabel="Delete Recruiter"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default ManageRecruiters;
