import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ROLE_NAV_ITEMS = {
  student: [
    { label: 'Dashboard', to: '/student/dashboard' },
    { label: 'My Profile', to: '/student/profile' },
    { label: 'Browse Jobs', to: '/student/jobs' },
    { label: 'My Applications', to: '/student/applications' },
    { label: 'Interview Schedule', to: '/student/interviews' },
    { label: 'Notifications', to: '/student/notifications' },
  ],
  recruiter: [
    { label: 'Dashboard', to: '/recruiter/dashboard' },
    { label: 'Company Profile', to: '/recruiter/company' },
    { label: 'Create Job', to: '/recruiter/jobs/new' },
    { label: 'Manage Jobs', to: '/recruiter/jobs' },
    { label: 'Schedule Interviews', to: '/recruiter/interviews' },
    { label: 'Notifications', to: '/recruiter/notifications' },
  ],
  admin: [
    { label: 'Dashboard', to: '/admin/dashboard' },
    { label: 'Manage Students', to: '/admin/students' },
    { label: 'Manage Recruiters', to: '/admin/recruiters' },
    { label: 'Manage Companies', to: '/admin/companies' },
    { label: 'Manage Jobs', to: '/admin/jobs' },
    { label: 'Analytics', to: '/admin/analytics' },
    { label: 'Notifications', to: '/admin/notifications' },
  ],
};

const DashboardLayout = ({ title }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = ROLE_NAV_ITEMS[user?.role] || [];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="dashboard-shell">
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <Link to="/" className="sidebar-brand" onClick={() => setSidebarOpen(false)}>
          <span className="brand-mark">CH</span>
          <span>CampusHire</span>
        </Link>

        <nav className="sidebar-nav" aria-label="Dashboard navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              onClick={() => setSidebarOpen(false)}
            >
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div style={{ marginBottom: '0.85rem', padding: '0 0.5rem' }}>
            <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{user?.name}</div>
            <div style={{ fontSize: '0.78rem', color: '#94a3b8', textTransform: 'capitalize' }}>
              {user?.role} Portal
            </div>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm btn-block"
            style={{ background: 'rgba(255,255,255,0.08)', color: '#fff', borderColor: 'rgba(255,255,255,0.2)' }}
            onClick={handleLogout}
          >
            Sign Out
          </button>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              ☰
            </button>
            <h1 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: 'var(--navy-900)' }}>
              {title || 'Dashboard'}
            </h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span className="badge badge-navy" style={{ textTransform: 'capitalize' }}>
              {user?.role}
            </span>
            <span style={{ fontSize: '0.875rem', color: 'var(--slate-600)' }}>{user?.email}</span>
          </div>
        </header>

        <main className="dashboard-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
