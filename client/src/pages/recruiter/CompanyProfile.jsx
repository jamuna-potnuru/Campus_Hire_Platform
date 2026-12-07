import { useEffect, useState } from 'react';
import Loader from '../../components/Loader';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';

const CompanyProfile = () => {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    industry: '',
    website: '',
    location: '',
    size: '50-200',
    description: '',
  });

  useEffect(() => {
    const loadCompany = async () => {
      try {
        const { data } = await api.get('/company/me');
        if (data.company) {
          setFormData({
            name: data.company.name || '',
            industry: data.company.industry || '',
            website: data.company.website || '',
            location: data.company.location || '',
            size: data.company.size || '50-200',
            description: data.company.description || '',
          });
        }
      } catch (error) {
        showToast(error.response?.data?.message || 'Failed to load company profile.', 'error');
      } finally {
        setLoading(false);
      }
    };
    loadCompany();
  }, [showToast]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      showToast('Company name is required.', 'error');
      return;
    }

    setSaving(true);
    try {
      await api.put('/company/me', formData);
      showToast('Company profile saved successfully.', 'success');
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to save company profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader text="Loading company profile..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Company Profile</h2>
          <p>Provide accurate organization details shown to students and placement officers.</p>
        </div>
      </div>

      <form className="card" style={{ maxWidth: '760px' }} onSubmit={handleSubmit}>
        <div className="form-grid-2">
          <div className="form-group">
            <label htmlFor="comp-name" className="form-label">
              Company Name *
            </label>
            <input
              id="comp-name"
              name="name"
              className="form-control"
              placeholder="e.g. Acme Technologies"
              value={formData.name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="comp-industry" className="form-label">
              Industry
            </label>
            <input
              id="comp-industry"
              name="industry"
              className="form-control"
              placeholder="Enterprise SaaS & Cloud"
              value={formData.industry}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label htmlFor="comp-location" className="form-label">
              Headquarters / Location
            </label>
            <input
              id="comp-location"
              name="location"
              className="form-control"
              placeholder="Bengaluru, India"
              value={formData.location}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="comp-size" className="form-label">
              Company Size
            </label>
            <select
              id="comp-size"
              name="size"
              className="form-control"
              value={formData.size}
              onChange={handleChange}
            >
              <option value="1-50">1-50 employees</option>
              <option value="50-200">50-200 employees</option>
              <option value="200-500">200-500 employees</option>
              <option value="500-1000">500-1000 employees</option>
              <option value="1000+">1000+ employees</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="comp-website" className="form-label">
            Company Website
          </label>
          <input
            id="comp-website"
            name="website"
            className="form-control"
            placeholder="https://company.com"
            value={formData.website}
            onChange={handleChange}
          />
        </div>

        <div className="form-group">
          <label htmlFor="comp-desc" className="form-label">
            About the Company
          </label>
          <textarea
            id="comp-desc"
            name="description"
            rows={4}
            className="form-control"
            placeholder="Describe your company mission, products, and campus culture..."
            value={formData.description}
            onChange={handleChange}
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving...' : 'Save Company Profile'}
        </button>
      </form>
    </div>
  );
};

export default CompanyProfile;
