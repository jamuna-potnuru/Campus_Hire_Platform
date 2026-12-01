const EmptyState = ({ title, description, action }) => (
  <div className="empty-state card">
    <div className="empty-state-icon" aria-hidden="true">
      □
    </div>
    <h3 style={{ margin: '0 0 0.4rem', color: 'var(--navy-900)' }}>{title}</h3>
    <p style={{ margin: '0 auto 1.25rem', maxWidth: '440px', color: 'var(--slate-500)' }}>
      {description}
    </p>
    {action || null}
  </div>
);

export default EmptyState;
