import { useEffect, useState } from 'react';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';
import { formatDate } from '../../utils/constants';

const StudentInterviews = () => {
  const { showToast } = useToast();
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadInterviews = async () => {
      try {
        const { data } = await api.get('/interviews/student');
        setInterviews(data.interviews || []);
      } catch (error) {
        showToast(error.response?.data?.message || 'Failed to load interview schedule.', 'error');
      } finally {
        setLoading(false);
      }
    };
    loadInterviews();
  }, [showToast]);

  if (loading) return <Loader text="Loading your interview schedule..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Interview Schedule</h2>
          <p>View your scheduled campus and virtual interviews with joining details.</p>
        </div>
      </div>

      {interviews.length === 0 ? (
        <EmptyState
          title="No interviews scheduled yet"
          description="When recruiters shortlist your profile and schedule an interview, all details will appear here."
        />
      ) : (
        <div className="grid-2">
          {interviews.map((iv) => (
            <div key={iv._id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', marginBottom: '0.75rem' }}>
                <div>
                  <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--blue-600)' }}>
                    {iv.company?.name}
                  </div>
                  <h3 style={{ margin: '0.15rem 0 0', color: 'var(--navy-900)' }}>
                    {iv.job?.title}
                  </h3>
                </div>
                <StatusBadge status={iv.status} />
              </div>

              <div style={{ display: 'grid', gap: '0.45rem', fontSize: '0.9rem', color: 'var(--slate-700)' }}>
                <div>
                  <strong>Round:</strong> {iv.round}
                </div>
                <div>
                  <strong>Date & Time:</strong> {formatDate(iv.scheduledDate)} at{' '}
                  {iv.scheduledTime}
                </div>
                <div>
                  <strong>Mode:</strong> {iv.mode}
                </div>
                <div>
                  <strong>Meeting Link / Venue:</strong>{' '}
                  {iv.meetingDetails?.startsWith('http') ? (
                    <a
                      href={iv.meetingDetails}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: 'var(--blue-600)', textDecoration: 'underline' }}
                    >
                      {iv.meetingDetails}
                    </a>
                  ) : (
                    iv.meetingDetails
                  )}
                </div>
                {iv.notes && (
                  <div style={{ marginTop: '0.35rem', background: 'var(--slate-50)', padding: '0.65rem', borderRadius: 'var(--radius-sm)' }}>
                    <strong>Instructions:</strong> {iv.notes}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default StudentInterviews;
