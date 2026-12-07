import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from './EmptyState';
import Loader from './Loader';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import { formatDate } from '../utils/constants';

const NotificationsView = ({ heading = 'Notifications' }) => {
  const { socket } = useSocket();
  const { showToast } = useToast();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to load notifications.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    if (!socket) return undefined;
    const handleNew = (notif) => {
      setNotifications((prev) => [notif, ...prev]);
      setUnreadCount((prev) => prev + 1);
    };
    socket.on('notification:new', handleNew);
    return () => {
      socket.off('notification:new', handleNew);
    };
  }, [socket]);

  const handleMarkRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((item) => (item._id === id ? { ...item, isRead: true } : item))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      showToast(error.response?.data?.message || 'Could not update notification.', 'error');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
      showToast('All notifications marked as read.', 'success');
    } catch (error) {
      showToast(error.response?.data?.message || 'Could not mark all as read.', 'error');
    }
  };

  if (loading) return <Loader text="Loading notifications..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>{heading}</h2>
          <p>
            Stay updated on applications, shortlists, interview schedules, and placement cell
            announcements.
          </p>
        </div>
        {unreadCount > 0 && (
          <button type="button" className="btn btn-outline btn-sm" onClick={handleMarkAllRead}>
            Mark All Read ({unreadCount})
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          title="No notifications yet"
          description="You will receive real-time alerts here when applications or interviews are updated."
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {notifications.map((item) => (
            <div
              key={item._id}
              className="card"
              style={{
                borderLeft: item.isRead
                  ? '4px solid var(--slate-200)'
                  : '4px solid var(--blue-600)',
                background: item.isRead ? 'var(--white)' : 'var(--blue-50)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  alignItems: 'flex-start',
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem' }}>
                    <strong style={{ color: 'var(--navy-900)' }}>{item.title}</strong>
                    {!item.isRead && <span className="badge badge-navy">New</span>}
                  </div>
                  <p style={{ margin: '0 0 0.45rem', color: 'var(--slate-700)', fontSize: '0.93rem' }}>
                    {item.message}
                  </p>
                  <span style={{ fontSize: '0.8rem', color: 'var(--slate-500)' }}>
                    {formatDate(item.createdAt)}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  {item.link && (
                    <Link to={item.link} className="btn btn-outline btn-sm">
                      View
                    </Link>
                  )}
                  {!item.isRead && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleMarkRead(item._id)}
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default NotificationsView;
