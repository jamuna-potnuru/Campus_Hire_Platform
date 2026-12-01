import { useCallback, useEffect, useState } from 'react';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';
import { formatDate } from '../../utils/constants';

const ManageNotifications = () => {
  const { showToast } = useToast();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [formData, setFormData] = useState({
    targetRole: 'all',
    title: '',
    message: '',
  });

  const loadNotifications = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/notifications');
      setNotifications(data.notifications || []);
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to load platform notifications.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleBroadcast = async (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.message.trim()) {
      showToast('Title and message are required.', 'error');
      return;
    }

    setSending(true);
    try {
      const { data } = await api.post('/admin/notifications/broadcast', formData);
      showToast(data.message, 'success');
      setFormData({ targetRole: 'all', title: '', message: '' });
      await loadNotifications();
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to send announcement.', 'error');
    } finally {
      setSending(false);
    }
  };

  if (loading) return <Loader text="Loading platform notifications..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Platform Notifications</h2>
          <p>Broadcast placement announcements and inspect recent system alerts.</p>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <form className="card" onSubmit={handleBroadcast}>
          <h3 style={{ marginTop: 0, color: 'var(--navy-900)' }}>Send Announcement</h3>

          <div className="form-group">
            <label htmlFor="notif-audience" className="form-label">
              Target Audience
            </label>
            <select
              id="notif-audience"
              className="form-control"
              value={formData.targetRole}
              onChange={(e) => setFormData((p) => ({ ...p, targetRole: e.target.value }))}
            >
              <option value="all">All Active Students & Recruiters</option>
              <option value="student">Students Only</option>
              <option value="recruiter">Recruiters Only</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="notif-title" className="form-label">
              Title *
            </label>
            <input
              id="notif-title"
              className="form-control"
              placeholder="e.g. Placement Drive Orientation Tomorrow"
              value={formData.title}
              onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="notif-msg" className="form-label">
              Message *
            </label>
            <textarea
              id="notif-msg"
              rows={4}
              className="form-control"
              placeholder="Write announcement details..."
              value={formData.message}
              onChange={(e) => setFormData((p) => ({ ...p, message: e.target.value }))}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={sending}>
            {sending ? 'Sending...' : 'Broadcast Notification'}
          </button>
        </form>

        <div className="card">
          <h3 style={{ marginTop: 0, color: 'var(--navy-900)' }}>Recent Platform Alerts</h3>
          {notifications.length === 0 ? (
            <EmptyState
              title="No notifications recorded"
              description="System and broadcast notifications will appear here."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '520px', overflowY: 'auto' }}>
              {notifications.slice(0, 20).map((n) => (
                <div
                  key={n._id}
                  style={{
                    padding: '0.75rem',
                    border: '1px solid var(--slate-200)',
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <strong style={{ color: 'var(--navy-900)' }}>{n.title}</strong>
                    <span className="badge badge-navy" style={{ textTransform: 'capitalize' }}>
                      {n.recipient?.role || 'user'}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.86rem', color: 'var(--slate-700)', margin: '0.25rem 0' }}>
                    {n.message}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--slate-500)' }}>
                    To: {n.recipient?.name || 'User'} • {formatDate(n.createdAt)}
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

export default ManageNotifications;
