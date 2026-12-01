import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Loader from '../../components/Loader';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';

const PIE_COLORS = ['#0f2447', '#2563eb', '#0284c7', '#7c3aed', '#16a34a', '#dc2626'];

const AdminAnalytics = () => {
  const { showToast } = useToast();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        const { data } = await api.get('/admin/analytics');
        setAnalytics(data);
      } catch (error) {
        showToast(error.response?.data?.message || 'Failed to load placement analytics.', 'error');
      } finally {
        setLoading(false);
      }
    };
    loadAnalytics();
  }, [showToast]);

  if (loading) return <Loader text="Generating placement analytics..." />;

  const summary = analytics?.summary || {};
  const statusBreakdown = analytics?.statusBreakdown || [];
  const companyWise = analytics?.companyWise || [];
  const branchWise = analytics?.branchWise || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Placement Analytics & Insights</h2>
          <p>Real-time statistics across applications, shortlists, selections, and companies.</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{summary.totalApplications ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Shortlisted / Advanced</div>
          <div className="stat-value">{summary.shortlistedOrFurther ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Selections</div>
          <div className="stat-value" style={{ color: 'var(--success-600)' }}>
            {summary.selected ?? 0}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Approved Drives</div>
          <div className="stat-value">{summary.approvedJobs ?? 0}</div>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: '1.5rem' }}>
        <div className="card">
          <h3 style={{ marginTop: 0, color: 'var(--navy-900)' }}>
            Applications by Pipeline Stage
          </h3>
          <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
              <BarChart data={statusBreakdown} margin={{ top: 10, right: 16, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-15} textAnchor="end" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" name="Applications" fill="#1e3a8a" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0, color: 'var(--navy-900)' }}>
            Selection & Stage Share
          </h3>
          <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={statusBreakdown.filter((item) => item.count > 0)}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={95}
                  label
                >
                  {statusBreakdown
                    .filter((item) => item.count > 0)
                    .map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 style={{ marginTop: 0, color: 'var(--navy-900)' }}>
            Company-Wise Recruitment Funnel
          </h3>
          <div style={{ width: '100%', height: 310 }}>
            <ResponsiveContainer>
              <BarChart data={companyWise} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="company" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="applications" name="Applications" fill="#0f2447" radius={[4, 4, 0, 0]} />
                <Bar dataKey="shortlisted" name="Shortlisted+" fill="#2563eb" radius={[4, 4, 0, 0]} />
                <Bar dataKey="selected" name="Selected" fill="#16a34a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0, color: 'var(--navy-900)' }}>
            Branch-Wise Applications & Selections
          </h3>
          <div style={{ width: '100%', height: 310 }}>
            <ResponsiveContainer>
              <BarChart data={branchWise} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="branch" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="applications" name="Applications" fill="#1e3a8a" radius={[4, 4, 0, 0]} />
                <Bar dataKey="selected" name="Selected" fill="#16a34a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminAnalytics;
