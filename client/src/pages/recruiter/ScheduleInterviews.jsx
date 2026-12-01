import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';
import { formatDate } from '../../utils/constants';

const ScheduleInterviews = () => {
  const { showToast } = useToast();
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadInterviews = useCallback(async () => {
    try {
      const { data } = await api.get('/interviews/recruiter');
      setInterviews(data.interviews || []);
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to load interviews.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadInterviews();
  }, [loadInterviews]);

  const handleStatusUpdate = async (interviewId, status) => {
    try {
      await api.patch(`/interviews/${interviewId}`, { status });
      setInterviews((prev) =>
        prev.map((iv) => (iv._id === interviewId ? { ...iv, status } : iv))
      );
      showToast(`Interview marked as ${status}.`, 'success');
    } catch (error) {
      showToast(error.response?.data?.message || 'Could not update interview status.', 'error');
    }
  };

  if (loading) return <Loader text="Loading scheduled interviews..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Scheduled Interviews</h2>
          <p>
            Manage candidate interview slots across your drives. To schedule a new interview, open
            Applicants under Manage Jobs.
          </p>
        </div>
        <Link to="/recruiter/jobs" className="btn btn-outline">
          Go to Manage Jobs
        </Link>
      </div>

      {interviews.length === 0 ? (
        <EmptyState
          title="No interviews scheduled yet"
          description="Open any job posting's Applicants list to schedule an interview with shortlisted students."
          action={
            <Link to="/recruiter/jobs" className="btn btn-primary">
              View Job Applicants
            </Link>
          }
        />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Candidate</th>
                <th>Job Role</th>
                <th>Round</th>
                <th>Date & Time</th>
                <th>Mode & Details</th>
                <th>Status</th>
                <th>Update</th>
              </tr>
            </thead>
            <tbody>
              {interviews.map((iv) => (
                <tr key={iv._id}>
                  <td>
                    <div style={{ fontWeight: 700, color: 'var(--navy-900)' }}>
                      {iv.student?.name}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--slate-500)' }}>
                      {iv.student?.email}
                    </div>
                  </td>
                  <td>{iv.job?.title}</td>
                  <td>{iv.round}</td>
                  <td>
                    <div>{formatDate(iv.scheduledDate)}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--slate-500)' }}>
                      {iv.scheduledTime}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{iv.mode}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--slate-600)' }}>
                      {iv.meetingDetails}
                    </div>
                  </td>
                  <td>
                    <StatusBadge status={iv.status} />
                  </td>
                  <td>
                    <select
                      className="form-control"
                      style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}
                      value={iv.status}
                      onChange={(e) => handleStatusUpdate(iv._id, e.target.value)}
                    >
                      <option value="Scheduled">Scheduled</option>
                      <option value="Rescheduled">Rescheduled</option>
                      <option value="Completed">Completed</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ScheduleInterviews;
