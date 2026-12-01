import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';
import { APPLICATION_STATUSES, downloadBlobFile, formatDate } from '../../utils/constants';

const JobApplicants = () => {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [job, setJob] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProfileModal, setSelectedProfileModal] = useState(null);
  const [interviewModalApp, setInterviewModalApp] = useState(null);
  const [interviewForm, setInterviewForm] = useState({
    round: 'Technical Round 1',
    scheduledDate: '',
    scheduledTime: '11:00 AM',
    mode: 'Online',
    meetingDetails: '',
    notes: '',
  });
  const [savingInterview, setSavingInterview] = useState(false);

  const loadApplicants = useCallback(async () => {
    try {
      const { data } = await api.get(`/applications/job/${jobId}`);
      setJob(data.job);
      setApplications(data.applications || []);
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to load applicants.', 'error');
      navigate('/recruiter/jobs');
    } finally {
      setLoading(false);
    }
  }, [jobId, navigate, showToast]);

  useEffect(() => {
    loadApplicants();
  }, [loadApplicants]);

  const handleStatusChange = async (applicationId, newStatus) => {
    try {
      await api.patch(`/applications/${applicationId}/status`, { status: newStatus });
      setApplications((prev) =>
        prev.map((app) => (app._id === applicationId ? { ...app, status: newStatus } : app))
      );
      showToast(`Candidate moved to "${newStatus}".`, 'success');
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to update status.', 'error');
    }
  };

  const handleDownloadResume = async (app) => {
    try {
      const res = await api.get(`/applications/${app._id}/resume`, { responseType: 'blob' });
      const filename =
        app.studentProfile?.resumeOriginalName ||
        `${app.student?.name?.replace(/\s+/g, '_') || 'Candidate'}_Resume.pdf`;
      downloadBlobFile(res.data, filename);
    } catch (error) {
      showToast(error.response?.data?.message || 'Resume unavailable for download.', 'error');
    }
  };

  const openScheduleModal = (app) => {
    setInterviewModalApp(app);
    if (app.interview) {
      setInterviewForm({
        round: app.interview.round || 'Technical Round 1',
        scheduledDate: app.interview.scheduledDate
          ? new Date(app.interview.scheduledDate).toISOString().split('T')[0]
          : '',
        scheduledTime: app.interview.scheduledTime || '11:00 AM',
        mode: app.interview.mode || 'Online',
        meetingDetails: app.interview.meetingDetails || '',
        notes: app.interview.notes || '',
      });
    } else {
      setInterviewForm({
        round: 'Technical Round 1',
        scheduledDate: '',
        scheduledTime: '11:00 AM',
        mode: 'Online',
        meetingDetails: '',
        notes: '',
      });
    }
  };

  const handleScheduleInterview = async (e) => {
    e.preventDefault();
    if (!interviewModalApp) return;
    setSavingInterview(true);
    try {
      await api.post('/interviews', {
        applicationId: interviewModalApp._id,
        ...interviewForm,
      });
      showToast('Interview scheduled and candidate notified!', 'success');
      setInterviewModalApp(null);
      await loadApplicants();
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to schedule interview.', 'error');
    } finally {
      setSavingInterview(false);
    }
  };

  if (loading) return <Loader text="Loading applicants..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ paddingLeft: 0, marginBottom: '0.35rem' }}
            onClick={() => navigate('/recruiter/jobs')}
          >
            ← Back to Manage Jobs
          </button>
          <h2>Applicants for {job?.title}</h2>
          <p>
            Review candidate academic profiles, download resumes, update hiring stages, and
            schedule interviews.
          </p>
        </div>
      </div>

      {applications.length === 0 ? (
        <EmptyState
          title="No applicants yet"
          description="Eligible students who apply for this job posting will appear here."
        />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Candidate</th>
                <th>Academics</th>
                <th>Resume</th>
                <th>Current Stage</th>
                <th>Update Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((app) => (
                <tr key={app._id}>
                  <td>
                    <div style={{ fontWeight: 700, color: 'var(--navy-900)' }}>
                      {app.student?.name}
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--slate-500)' }}>
                      {app.student?.email}
                    </div>
                  </td>
                  <td style={{ fontSize: '0.84rem' }}>
                    <div>{app.studentProfile?.branch || '—'}</div>
                    <div style={{ color: 'var(--slate-600)' }}>
                      CGPA: <strong>{app.studentProfile?.cgpa ?? '—'}</strong> • Batch{' '}
                      {app.studentProfile?.graduationYear || '—'}
                    </div>
                  </td>
                  <td>
                    {app.studentProfile?.resumeUrl || app.resumeUrl ? (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => handleDownloadResume(app)}
                      >
                        Download PDF
                      </button>
                    ) : (
                      <span style={{ fontSize: '0.82rem', color: 'var(--slate-400)' }}>
                        Not uploaded
                      </span>
                    )}
                  </td>
                  <td>
                    <StatusBadge status={app.status} />
                  </td>
                  <td>
                    <select
                      className="form-control"
                      style={{ minWidth: '170px', padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}
                      value={app.status}
                      onChange={(e) => handleStatusChange(app._id, e.target.value)}
                    >
                      {APPLICATION_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setSelectedProfileModal(app)}
                      >
                        Profile
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => openScheduleModal(app)}
                      >
                        {app.interview ? 'Reschedule' : 'Schedule Interview'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedProfileModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h3 style={{ margin: 0, color: 'var(--navy-900)' }}>
                {selectedProfileModal.student?.name}
              </h3>
              <button
                type="button"
                className="modal-close"
                onClick={() => setSelectedProfileModal(null)}
              >
                ×
              </button>
            </div>
            <div style={{ display: 'grid', gap: '0.65rem', fontSize: '0.92rem' }}>
              <div>
                <strong>Email:</strong> {selectedProfileModal.student?.email}
              </div>
              <div>
                <strong>Phone:</strong> {selectedProfileModal.studentProfile?.phone || '—'}
              </div>
              <div>
                <strong>College:</strong> {selectedProfileModal.studentProfile?.college || '—'}
              </div>
              <div>
                <strong>Branch & Batch:</strong>{' '}
                {selectedProfileModal.studentProfile?.branch} (
                {selectedProfileModal.studentProfile?.graduationYear})
              </div>
              <div>
                <strong>CGPA / Backlogs:</strong> {selectedProfileModal.studentProfile?.cgpa} CGPA
                • {selectedProfileModal.studentProfile?.activeBacklogs ?? 0} active backlogs
              </div>
              <div>
                <strong>Skills:</strong>
                <div className="chip-list" style={{ marginTop: '0.35rem' }}>
                  {(selectedProfileModal.studentProfile?.skills || []).map((sk) => (
                    <span key={sk} className="chip">
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
              {selectedProfileModal.coverNote && (
                <div>
                  <strong>Cover Note:</strong>
                  <p style={{ margin: '0.25rem 0 0', color: 'var(--slate-600)' }}>
                    {selectedProfileModal.coverNote}
                  </p>
                </div>
              )}
              <div>
                <strong>Applied On:</strong> {formatDate(selectedProfileModal.createdAt)}
              </div>
            </div>
          </div>
        </div>
      )}

      {interviewModalApp && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h3 style={{ margin: 0, color: 'var(--navy-900)' }}>
                Schedule Interview – {interviewModalApp.student?.name}
              </h3>
              <button
                type="button"
                className="modal-close"
                onClick={() => setInterviewModalApp(null)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleScheduleInterview}>
              <div className="form-group">
                <label className="form-label">Interview Round</label>
                <input
                  className="form-control"
                  value={interviewForm.round}
                  onChange={(e) => setInterviewForm((p) => ({ ...p, round: e.target.value }))}
                  required
                />
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Date *</label>
                  <input
                    type="date"
                    className="form-control"
                    value={interviewForm.scheduledDate}
                    onChange={(e) =>
                      setInterviewForm((p) => ({ ...p, scheduledDate: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Time *</label>
                  <input
                    className="form-control"
                    placeholder="11:00 AM"
                    value={interviewForm.scheduledTime}
                    onChange={(e) =>
                      setInterviewForm((p) => ({ ...p, scheduledTime: e.target.value }))
                    }
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Interview Mode *</label>
                <select
                  className="form-control"
                  value={interviewForm.mode}
                  onChange={(e) => setInterviewForm((p) => ({ ...p, mode: e.target.value }))}
                >
                  <option value="Online">Online</option>
                  <option value="On-Campus">On-Campus</option>
                  <option value="Phone">Phone</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Meeting Link / Campus Venue *</label>
                <input
                  className="form-control"
                  placeholder="https://meet.google.com/... or Placement Block Room 204"
                  value={interviewForm.meetingDetails}
                  onChange={(e) =>
                    setInterviewForm((p) => ({ ...p, meetingDetails: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Candidate Instructions (Optional)</label>
                <textarea
                  rows={2}
                  className="form-control"
                  value={interviewForm.notes}
                  onChange={(e) => setInterviewForm((p) => ({ ...p, notes: e.target.value }))}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setInterviewModalApp(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingInterview}>
                  {savingInterview ? 'Saving...' : 'Confirm Interview'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default JobApplicants;
