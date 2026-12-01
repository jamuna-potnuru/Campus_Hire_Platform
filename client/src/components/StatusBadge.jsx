const STATUS_CLASS_MAP = {
  Applied: 'badge-navy',
  'Under Review': 'badge-warning',
  Shortlisted: 'badge-info',
  'Interview Scheduled': 'badge-purple',
  Selected: 'badge-success',
  Rejected: 'badge-danger',
  approved: 'badge-success',
  pending: 'badge-warning',
  rejected: 'badge-danger',
  Scheduled: 'badge-navy',
  Rescheduled: 'badge-warning',
  Completed: 'badge-success',
  Cancelled: 'badge-danger',
};

const StatusBadge = ({ status }) => {
  const cls = STATUS_CLASS_MAP[status] || 'badge-navy';
  return (
    <span className={`badge ${cls}`} style={{ textTransform: 'capitalize' }}>
      {status}
    </span>
  );
};

export default StatusBadge;
