import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Loader from '../../components/Loader';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';
import { ACADEMIC_BRANCHES, GRADUATION_YEARS } from '../../utils/constants';

const CreateJob = () => {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(isEditing);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    skills: '',
    location: '',
    jobType: 'Full-time',
    salary: '',
    minCgpa: 7.0,
    eligibleBranches: ['Computer Science', 'Information Technology'],
    eligibleGraduationYears: [2027],
    maxBacklogs: 0,
    openings: 1,
    deadline: '',
  });

  useEffect(() => {
    if (!isEditing) return;
    const loadJob = async () => {
      try {
        const { data } = await api.get(`/jobs/${id}`);
        const j = data.job;
        setFormData({
          title: j.title || '',
          description: j.description || '',
          skills: (j.skills || []).join(', '),
          location: j.location || '',
          jobType: j.jobType || 'Full-time',
          salary: j.salary || '',
          minCgpa: j.minCgpa ?? 0,
          eligibleBranches: j.eligibleBranches || [],
          eligibleGraduationYears: j.eligibleGraduationYears || [],
          maxBacklogs: j.maxBacklogs ?? 0,
          openings: j.openings ?? 1,
          deadline: j.deadline ? new Date(j.deadline).toISOString().split('T')[0] : '',
        });
      } catch (error) {
        showToast(error.response?.data?.message || 'Unable to load job posting.', 'error');
        navigate('/recruiter/jobs');
      } finally {
        setLoading(false);
      }
    };
    loadJob();
  }, [id, isEditing, navigate, showToast]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const toggleArrayItem = (field, item) => {
    setFormData((prev) => {
      const current = prev[field];
      const exists = current.includes(item);
      return {
        ...prev,
        [field]: exists ? current.filter((x) => x !== item) : [...current, item],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.description.trim() || !formData.location.trim() || !formData.salary.trim() || !formData.deadline) {
      showToast('Please fill in all required job fields.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        minCgpa: Number(formData.minCgpa),
        maxBacklogs: Number(formData.maxBacklogs),
        openings: Number(formData.openings),
      };

      if (isEditing) {
        await api.put(`/jobs/${id}`, payload);
        showToast('Job posting updated successfully.', 'success');
      } else {
        await api.post('/jobs', payload);
        showToast('Job posted and submitted for placement approval.', 'success');
      }
      navigate('/recruiter/jobs');
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to save job posting.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loader text="Loading job details..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>{isEditing ? 'Edit Job Posting' : 'Create Campus Job Posting'}</h2>
          <p>
            Define job details and academic eligibility criteria. New postings require placement
            admin approval before students can view them.
          </p>
        </div>
      </div>

      <form className="card" style={{ maxWidth: '880px' }} onSubmit={handleSubmit}>
        <div className="form-grid-2">
          <div className="form-group">
            <label htmlFor="job-title" className="form-label">
              Job Title *
            </label>
            <input
              id="job-title"
              name="title"
              className="form-control"
              placeholder="Software Development Engineer"
              value={formData.title}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="job-type" className="form-label">
              Job Type *
            </label>
            <select
              id="job-type"
              name="jobType"
              className="form-control"
              value={formData.jobType}
              onChange={handleChange}
            >
              <option value="Full-time">Full-time</option>
              <option value="Internship">Internship</option>
              <option value="Internship + PPO">Internship + PPO</option>
            </select>
          </div>
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label htmlFor="job-location" className="form-label">
              Work Location *
            </label>
            <input
              id="job-location"
              name="location"
              className="form-control"
              placeholder="Bengaluru / Hybrid"
              value={formData.location}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="job-salary" className="form-label">
              Salary / Stipend *
            </label>
            <input
              id="job-salary"
              name="salary"
              className="form-control"
              placeholder="14 LPA or 45,000 / month"
              value={formData.salary}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="job-skills" className="form-label">
            Required Skills (comma-separated)
          </label>
          <input
            id="job-skills"
            name="skills"
            className="form-control"
            placeholder="React, Node.js, MongoDB, Data Structures"
            value={formData.skills}
            onChange={handleChange}
          />
        </div>

        <div className="form-group">
          <label htmlFor="job-desc" className="form-label">
            Job Description *
          </label>
          <textarea
            id="job-desc"
            name="description"
            rows={4}
            className="form-control"
            placeholder="Describe role responsibilities, selection rounds, and expectations..."
            value={formData.description}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label htmlFor="job-cgpa" className="form-label">
              Minimum CGPA (0 - 10)
            </label>
            <input
              id="job-cgpa"
              name="minCgpa"
              type="number"
              step="0.1"
              min="0"
              max="10"
              className="form-control"
              value={formData.minCgpa}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="job-backlogs" className="form-label">
              Maximum Allowed Active Backlogs
            </label>
            <input
              id="job-backlogs"
              name="maxBacklogs"
              type="number"
              min="0"
              max="50"
              className="form-control"
              value={formData.maxBacklogs}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label htmlFor="job-openings" className="form-label">
              Number of Openings
            </label>
            <input
              id="job-openings"
              name="openings"
              type="number"
              min="1"
              className="form-control"
              value={formData.openings}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="job-deadline" className="form-label">
              Application Deadline *
            </label>
            <input
              id="job-deadline"
              name="deadline"
              type="date"
              className="form-control"
              value={formData.deadline}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <span className="form-label">
            Eligible Branches (leave all unchecked to allow every branch)
          </span>
          <div className="checkbox-grid">
            {ACADEMIC_BRANCHES.map((branch) => (
              <label key={branch} className="checkbox-item">
                <input
                  type="checkbox"
                  checked={formData.eligibleBranches.includes(branch)}
                  onChange={() => toggleArrayItem('eligibleBranches', branch)}
                />
                <span>{branch}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="form-group">
          <span className="form-label">
            Eligible Graduation Years (leave all unchecked to allow all years)
          </span>
          <div className="chip-list">
            {GRADUATION_YEARS.map((year) => (
              <label key={year} className="checkbox-item">
                <input
                  type="checkbox"
                  checked={formData.eligibleGraduationYears.includes(year)}
                  onChange={() => toggleArrayItem('eligibleGraduationYears', year)}
                />
                <span>{year}</span>
              </label>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : isEditing ? 'Update Job Posting' : 'Publish Job Posting'}
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => navigate('/recruiter/jobs')}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateJob;
