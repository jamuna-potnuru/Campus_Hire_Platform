const checkEligibility = (profile, job) => {
  const reasons = [];

  if (!profile) {
    return {
      isEligible: false,
      profileComplete: false,
      reasons: ['Please complete your student academic profile before checking eligibility or applying.'],
    };
  }

  const missingFields = [];
  if (!profile.college || !profile.college.trim()) missingFields.push('College');
  if (!profile.branch || !profile.branch.trim()) missingFields.push('Branch');
  if (profile.graduationYear === undefined || profile.graduationYear === null) {
    missingFields.push('Graduation Year');
  }
  if (profile.cgpa === undefined || profile.cgpa === null) missingFields.push('CGPA');

  if (missingFields.length > 0) {
    return {
      isEligible: false,
      profileComplete: false,
      reasons: [`Complete your profile first (missing: ${missingFields.join(', ')}).`],
    };
  }

  if (typeof job.minCgpa === 'number' && Number(profile.cgpa) < job.minCgpa) {
    reasons.push(
      `Minimum CGPA required is ${job.minCgpa.toFixed(2)}, while your CGPA is ${Number(profile.cgpa).toFixed(2)}.`
    );
  }

  if (Array.isArray(job.eligibleBranches) && job.eligibleBranches.length > 0) {
    const normalizedStudentBranch = profile.branch.trim().toLowerCase();
    const allowed = job.eligibleBranches.map((b) => String(b).trim().toLowerCase());
    if (!allowed.includes(normalizedStudentBranch)) {
      reasons.push(
        `Eligible branches: ${job.eligibleBranches.join(', ')} (your branch: ${profile.branch}).`
      );
    }
  }

  if (Array.isArray(job.eligibleGraduationYears) && job.eligibleGraduationYears.length > 0) {
    const allowedYears = job.eligibleGraduationYears.map((y) => Number(y));
    if (!allowedYears.includes(Number(profile.graduationYear))) {
      reasons.push(
        `Eligible graduation year(s): ${allowedYears.join(', ')} (your year: ${profile.graduationYear}).`
      );
    }
  }

  const studentBacklogs = Number(profile.activeBacklogs || 0);
  const maxBacklogs = typeof job.maxBacklogs === 'number' ? job.maxBacklogs : 0;
  if (studentBacklogs > maxBacklogs) {
    reasons.push(
      `Maximum allowed active backlogs: ${maxBacklogs} (your active backlogs: ${studentBacklogs}).`
    );
  }

  if (job.deadline && new Date(job.deadline) < new Date()) {
    reasons.push('The application deadline for this job has passed.');
  }

  return {
    isEligible: reasons.length === 0,
    profileComplete: true,
    reasons,
  };
};

module.exports = {
  checkEligibility,
};
