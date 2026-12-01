import { useCallback, useEffect, useState } from 'react';
import ConfirmDialog from '../../components/ConfirmDialog';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';

const ManageStudents = () => {
  const { showToast } = useToast();
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadStudents = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/students');
      setStudents(data.students || []);
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to load students.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const handleToggleStatus = async (student) => {
    try {
      const { data } = await api.patch(`/admin/users/${student._id}/toggle-status`);
      setStudents((prev) =>
        prev.map((s) => (s._id === student._id ? { ...s, isActive: data.user.isActive } : s))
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
      await api.delete(`/admin/students/${deleteTarget._id}`);
      setStudents((prev) => prev.filter((s) => s._id !== deleteTarget._id));
      showToast('Student account deleted.', 'success');
      setDeleteTarget(null);
    } catch (error) {
      showToast(error.response?.data?.message || 'Could not delete student.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const filtered = students.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      (s.profile?.branch || '').toLowerCase().includes(q)
    );
  });

  if (loading) return <Loader text="Loading student accounts..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Manage Students</h2>
          <p>View student academic profiles, activate/deactivate accounts, or remove records.</p>
        </div>
      </div>

      <div className="filter-bar">
        <input
          className="form-control"
          placeholder="Search students by name, email, or branch..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No students found"
          description="No student accounts match your current search filter."
        />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Branch & Batch</th>
                <th>CGPA / Backlogs</th>
                <th>Applications</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((student) => (
                <tr key={student._id}>
                  <td>
                    <div style={{ fontWeight: 700, color: 'var(--navy-900)' }}>{student.name}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--slate-500)' }}>
                      {student.email}
                    </div>
                  </td>
                  <td>
                    <div>{student.profile?.branch || 'Profile incomplete'}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--slate-500)' }}>
                      {student.profile?.graduationYear
                        ? `Batch ${student.profile.graduationYear}`
                        : '—'}
                    </div>
                  </td>
                  <td>
                    {student.profile?.cgpa !== undefined
                      ? `${student.profile.cgpa} CGPA • ${student.profile.activeBacklogs ?? 0} backlogs`
                      : '—'}
                  </td>
                  <td>{student.applicationCount || 0}</td>
                  <td>
                    <span className={`badge ${student.isActive ? 'badge-success' : 'badge-danger'}`}>
                      {student.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.45rem' }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => handleToggleStatus(student)}
                      >
                        {student.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ color: 'var(--danger-600)' }}
                        onClick={() => setDeleteTarget(student)}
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
        title="Delete Student Account"
        message={`Permanently delete "${deleteTarget?.name}" and all of their applications and interviews?`}
        confirmLabel="Delete Student"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default ManageStudents;
