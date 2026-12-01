import { useCallback, useEffect, useState } from 'react';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';

const ManageCompanies = () => {
  const { showToast } = useToast();
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadCompanies = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/companies');
      setCompanies(data.companies || []);
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to load companies.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadCompanies();
  }, [loadCompanies]);

  const handleToggleVerify = async (companyId) => {
    try {
      const { data } = await api.patch(`/admin/companies/${companyId}/verify`);
      setCompanies((prev) =>
        prev.map((c) => (c._id === companyId ? { ...c, isVerified: data.company.isVerified } : c))
      );
      showToast(data.message, 'success');
    } catch (error) {
      showToast(error.response?.data?.message || 'Could not update verification.', 'error');
    }
  };

  if (loading) return <Loader text="Loading partner companies..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Manage Partner Companies</h2>
          <p>Verify employer organizations participating in campus placements.</p>
        </div>
      </div>

      {companies.length === 0 ? (
        <EmptyState
          title="No companies registered yet"
          description="Companies appear here once recruiters complete their organization profile."
        />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Company</th>
                <th>Industry & Size</th>
                <th>Recruiter Contact</th>
                <th>Jobs</th>
                <th>Verification</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {companies.map((company) => (
                <tr key={company._id}>
                  <td>
                    <div style={{ fontWeight: 700, color: 'var(--navy-900)' }}>{company.name}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--slate-500)' }}>
                      {company.location || '—'}
                    </div>
                  </td>
                  <td>
                    <div>{company.industry || '—'}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--slate-500)' }}>
                      {company.size}
                    </div>
                  </td>
                  <td>
                    <div>{company.recruiter?.name}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--slate-500)' }}>
                      {company.recruiter?.email}
                    </div>
                  </td>
                  <td>{company.jobCount || 0}</td>
                  <td>
                    <span
                      className={`badge ${company.isVerified ? 'badge-success' : 'badge-warning'}`}
                    >
                      {company.isVerified ? 'Verified' : 'Unverified'}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handleToggleVerify(company._id)}
                    >
                      {company.isVerified ? 'Mark Unverified' : 'Verify Company'}
                    </button>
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

export default ManageCompanies;
