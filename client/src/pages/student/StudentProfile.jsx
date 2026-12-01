import { useEffect, useState } from 'react';
import Loader from '../../components/Loader';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';
import {
  ACADEMIC_BRANCHES,
  GRADUATION_YEARS,
  downloadBlobFile,
  formatDate,
} from '../../utils/constants';

const StudentProfile = () => {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    college: '',
    branch: '',
    graduationYear: 2027,
    cgpa: '',
    activeBacklogs: 0,
    skills: '',
    bio: '',
    linkedinUrl: '',
    githubUrl: '',
  });
  const [resumeFile, setResumeFile] = useState(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const { data } = await api.get('/student/profile');
        const p = data.profile;
        setProfile(p);
        setFormData({
          name: p.user?.name || '',
          email: p.user?.email || '',
          phone: p.phone || '',
          college: p.college || '',
          branch: p.branch || '',
          graduationYear: p.graduationYear || 2027,
          cgpa: p.cgpa ?? '',
          activeBacklogs: p.activeBacklogs ?? 0,
          skills: (p.skills || []).join(', '),
          bio: p.bio || '',
          linkedinUrl: p.linkedinUrl || '',
          githubUrl: p.githubUrl || '',
        });
      } catch (error) {
        showToast(error.response?.data?.message || 'Failed to load profile.', 'error');
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [showToast]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!formData.college.trim() || !formData.branch || formData.cgpa === '') {
      showToast('Please fill in college, branch, and CGPA.', 'error');
      return;
    }
    const cgpaNum = Number(formData.cgpa);
    if (Number.isNaN(cgpaNum) || cgpaNum < 0 || cgpaNum > 10) {
      showToast('CGPA must be between 0 and 10.', 'error');
      return;
    }

    setSaving(true);
    try {
      const { data } = await api.put('/student/profile', {
        name: formData.name,
        phone: formData.phone,
        college: formData.college,
        branch: formData.branch,
        graduationYear: Number(formData.graduationYear),
        cgpa: cgpaNum,
        activeBacklogs: Number(formData.activeBacklogs || 0),
        skills: formData.skills,
        bio: formData.bio,
        linkedinUrl: formData.linkedinUrl,
        githubUrl: formData.githubUrl,
      });
      setProfile(data.profile);
      showToast('Academic profile saved successfully.', 'success');
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to save profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleResumeUpload = async (e) => {
    e.preventDefault();
    if (!resumeFile) {
      showToast('Please choose a PDF file first.', 'error');
      return;
    }
    if (resumeFile.type !== 'application/pdf') {
      showToast('Only PDF files are permitted.', 'error');
      return;
    }
    if (resumeFile.size > 5 * 1024 * 1024) {
      showToast('Resume must be smaller than 5 MB.', 'error');
      return;
    }

    const payload = new FormData();
    payload.append('resume', resumeFile);

    setUploading(true);
    try {
      const { data } = await api.post('/student/resume', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setProfile(data.profile);
      setResumeFile(null);
      showToast('PDF resume uploaded successfully.', 'success');
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to upload resume.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadResume = async () => {
    try {
      const res = await api.get('/student/resume/download', { responseType: 'blob' });
      downloadBlobFile(res.data, profile?.resumeOriginalName || 'My_Resume.pdf');
    } catch (error) {
      showToast(error.response?.data?.message || 'Unable to download resume.', 'error');
    }
  };

  if (loading) return <Loader text="Loading your profile..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>My Academic Profile & Resume</h2>
          <p>Keep your academic details and PDF resume accurate for automated eligibility checks.</p>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <form className="card" onSubmit={handleSaveProfile}>
          <h3 style={{ marginTop: 0, color: 'var(--navy-900)' }}>Academic & Contact Details</h3>

          <div className="form-grid-2">
            <div className="form-group">
              <label htmlFor="sp-name" className="form-label">
                Full Name
              </label>
              <input
                id="sp-name"
                name="name"
                className="form-control"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="sp-email" className="form-label">
                Email
              </label>
              <input
                id="sp-email"
                className="form-control"
                value={formData.email}
                disabled
                style={{ background: 'var(--slate-100)' }}
              />
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label htmlFor="sp-phone" className="form-label">
                Phone Number
              </label>
              <input
                id="sp-phone"
                name="phone"
                className="form-control"
                placeholder="+91 9876543210"
                value={formData.phone}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="sp-college" className="form-label">
                College / University *
              </label>
              <input
                id="sp-college"
                name="college"
                className="form-control"
                placeholder="National Institute of Technology"
                value={formData.college}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label htmlFor="sp-branch" className="form-label">
                Branch / Department *
              </label>
              <select
                id="sp-branch"
                name="branch"
                className="form-control"
                value={formData.branch}
                onChange={handleChange}
                required
              >
                <option value="">Select branch</option>
                {ACADEMIC_BRANCHES.map((branch) => (
                  <option key={branch} value={branch}>
                    {branch}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="sp-year" className="form-label">
                Graduation Year *
              </label>
              <select
                id="sp-year"
                name="graduationYear"
                className="form-control"
                value={formData.graduationYear}
                onChange={handleChange}
              >
                {GRADUATION_YEARS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label htmlFor="sp-cgpa" className="form-label">
                Current CGPA (0 - 10) *
              </label>
              <input
                id="sp-cgpa"
                name="cgpa"
                type="number"
                step="0.01"
                min="0"
                max="10"
                className="form-control"
                placeholder="8.50"
                value={formData.cgpa}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="sp-backlogs" className="form-label">
                Active Backlogs
              </label>
              <input
                id="sp-backlogs"
                name="activeBacklogs"
                type="number"
                min="0"
                max="50"
                className="form-control"
                value={formData.activeBacklogs}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="sp-skills" className="form-label">
              Technical Skills (comma-separated)
            </label>
            <input
              id="sp-skills"
              name="skills"
              className="form-control"
              placeholder="React, Node.js, Python, SQL"
              value={formData.skills}
              onChange={handleChange}
            />
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label htmlFor="sp-linkedin" className="form-label">
                LinkedIn URL
              </label>
              <input
                id="sp-linkedin"
                name="linkedinUrl"
                className="form-control"
                placeholder="https://linkedin.com/in/username"
                value={formData.linkedinUrl}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="sp-github" className="form-label">
                GitHub URL
              </label>
              <input
                id="sp-github"
                name="githubUrl"
                className="form-control"
                placeholder="https://github.com/username"
                value={formData.githubUrl}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="sp-bio" className="form-label">
              Summary / Career Objective
            </label>
            <textarea
              id="sp-bio"
              name="bio"
              rows={3}
              className="form-control"
              placeholder="Briefly describe your projects, internships, and career interests..."
              value={formData.bio}
              onChange={handleChange}
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving Profile...' : 'Save Profile'}
          </button>
        </form>

        <div className="card">
          <h3 style={{ marginTop: 0, color: 'var(--navy-900)' }}>Resume Vault (PDF)</h3>
          <p style={{ color: 'var(--slate-600)', fontSize: '0.92rem' }}>
            Upload your latest resume in PDF format (max 5 MB). Recruiters can download it
            directly from your applications.
          </p>

          {profile?.resumeUrl ? (
            <div className="alert alert-success" style={{ marginBottom: '1.25rem' }}>
              <div>
                <strong>{profile.resumeOriginalName || 'Uploaded Resume.pdf'}</strong>
                <div style={{ fontSize: '0.8rem', marginTop: '0.15rem' }}>
                  Last updated: {formatDate(profile.resumeUpdatedAt)}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleDownloadResume}
              >
                Download PDF
              </button>
            </div>
          ) : (
            <div className="alert alert-warning" style={{ marginBottom: '1.25rem' }}>
              <span>No PDF resume uploaded yet.</span>
            </div>
          )}

          <form onSubmit={handleResumeUpload}>
            <div className="form-group">
              <label htmlFor="resume-file" className="form-label">
                Select PDF Resume
              </label>
              <input
                id="resume-file"
                type="file"
                accept=".pdf,application/pdf"
                className="form-control"
                onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
              />
            </div>

            <button
              type="submit"
              className="btn btn-accent btn-block"
              disabled={uploading || !resumeFile}
            >
              {uploading
                ? 'Uploading...'
                : profile?.resumeUrl
                  ? 'Replace Resume PDF'
                  : 'Upload Resume PDF'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default StudentProfile;
