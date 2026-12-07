const { emitToRole } = require('../utils/socketManager');

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const FETCH_TIMEOUT_MS = 7000;

const INTERN_OR_EARLY_CAREER_RE =
  /\b(intern|internship|interns|co-op|coop|new grad|university|graduate|early career|apprentice|student)\b/i;
const TECH_ROLE_RE =
  /\b(software|engineer|developer|data|cloud|ml|ai|machine learning|security|frontend|backend|full[- ]stack|devops|sre|product|analyst|systems|qa|mobile|ios|android|platform|research)\b/i;

const GREENHOUSE_BOARDS = [
  { slug: 'databricks', company: 'Databricks' },
  { slug: 'stripe', company: 'Stripe' },
  { slug: 'coinbase', company: 'Coinbase' },
  { slug: 'figma', company: 'Figma' },
  { slug: 'cloudflare', company: 'Cloudflare' },
  { slug: 'discord', company: 'Discord' },
  { slug: 'airbnb', company: 'Airbnb' },
];

const LEVER_BOARDS = [{ slug: 'spotify', company: 'Spotify' }];

let cache = {
  jobs: [],
  lastSyncedAt: null,
  sources: [],
};
let inFlightSync = null;

const fetchJsonSafe = async (url) => {
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) CampusHire/1.0',
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const text = await res.text();
  return JSON.parse(text);
};

const fetchGoogleCareers = async () => {
  const res = await fetch(
    'https://www.google.com/about/careers/applications/jobs/results/?q=intern',
    {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) CampusHire/1.0',
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    }
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();
  const match =
    html.match(
      /AF_initDataCallback\(\{key:\s*'ds:1',\s*hash:\s*'[^']*',\s*data:([\s\S]*?),\s*sideChannel:\s*\{\}\}\);/
    ) ||
    html.match(
      /AF_initDataCallback\(\{key:\s*'ds:0',\s*hash:\s*'[^']*',\s*data:([\s\S]*?),\s*sideChannel:\s*\{\}\}\);/
    );
  if (!match) return [];
  const data = JSON.parse(match[1]);
  const list = Array.isArray(data?.[0]) ? data[0] : [];

  return list
    .filter((item) => Array.isArray(item) && item[0] && item[1])
    .slice(0, 15)
    .map((item) => {
      const id = String(item[0]);
      const title = String(item[1]);
      const rawLocs = Array.isArray(item[9])
        ? item[9].map((loc) => loc?.[0]).filter(Boolean)
        : [];
      const location =
        rawLocs.length > 2
          ? `${rawLocs[0]} (+${rawLocs.length - 1} locations)`
          : rawLocs.join(', ') || 'Multiple Locations';

      return {
        id: `ext-google-${id}`,
        source: 'Google Careers',
        isExternal: true,
        title,
        companyName: item[7] || 'Google',
        location,
        jobType: INTERN_OR_EARLY_CAREER_RE.test(title) ? 'Internship' : 'Full-time',
        skills: ['Google', 'Software Engineering', 'Internship'].filter(
          (tag) => tag !== 'Internship' || INTERN_OR_EARLY_CAREER_RE.test(title)
        ),
        postedAt: null,
        applyUrl: `https://www.google.com/about/careers/applications/jobs/results/${encodeURIComponent(id)}`,
      };
    });
};

const fetchMicrosoftCareers = async () => {
  const data = await fetchJsonSafe(
    'https://apply.careers.microsoft.com/api/pcsx/search?domain=microsoft.com&query=intern&location=&start=0'
  );
  const positions = Array.isArray(data?.data?.positions) ? data.data.positions : [];

  return positions.slice(0, 15).map((pos) => {
    const locs = Array.isArray(pos.locations) ? pos.locations.filter(Boolean) : [];
    const location =
      locs.length > 2
        ? `${locs[0]} (+${locs.length - 1} locations)`
        : locs.join(', ') || 'Global';
    const urlPath = pos.positionUrl || `/careers/job/${pos.id}`;
    return {
      id: `ext-microsoft-${pos.id}`,
      source: 'Microsoft Careers',
      isExternal: true,
      title: pos.name || 'Microsoft Role',
      companyName: 'Microsoft',
      location,
      jobType: INTERN_OR_EARLY_CAREER_RE.test(pos.name || '') ? 'Internship' : 'Full-time',
      skills: [pos.department || 'Engineering'].filter(Boolean),
      postedAt: pos.postedTs ? new Date(pos.postedTs * 1000).toISOString() : null,
      applyUrl: urlPath.startsWith('http')
        ? urlPath
        : `https://apply.careers.microsoft.com${urlPath}`,
    };
  });
};

const fetchAmazonJobs = async () => {
  const data = await fetchJsonSafe(
    'https://www.amazon.jobs/en/search.json?result_limit=20&sort=recent&base_query=intern'
  );
  const jobs = Array.isArray(data?.jobs) ? data.jobs : [];

  return jobs.slice(0, 15).map((job) => ({
    id: `ext-amazon-${job.id_icims || job.id}`,
    source: 'Amazon Jobs',
    isExternal: true,
    title: job.title,
    companyName: job.company_name || 'Amazon',
    location: job.normalized_location || job.location || 'Multiple Locations',
    jobType: INTERN_OR_EARLY_CAREER_RE.test(job.title || '') ? 'Internship' : 'Full-time',
    skills: [job.job_category, job.business_category].filter(Boolean),
    postedAt: job.posted_date ? new Date(job.posted_date).toISOString() : null,
    applyUrl: job.job_path
      ? `https://www.amazon.jobs${job.job_path}`
      : 'https://www.amazon.jobs',
  }));
};

const fetchGreenhouseBoard = async ({ slug, company }) => {
  const data = await fetchJsonSafe(`https://boards-api.greenhouse.io/v1/boards/${slug}/jobs`);
  const jobs = Array.isArray(data?.jobs) ? data.jobs : [];

  const matched = jobs.filter(
    (j) =>
      INTERN_OR_EARLY_CAREER_RE.test(j.title || '') ||
      (TECH_ROLE_RE.test(j.title || '') && /\b(junior|associate|entry|early)\b/i.test(j.title || ''))
  );

  return matched.slice(0, 8).map((job) => ({
    id: `ext-gh-${slug}-${job.id}`,
    source: 'Greenhouse',
    isExternal: true,
    title: job.title,
    companyName: company,
    location: job.location?.name || 'Remote / Multiple Locations',
    jobType: INTERN_OR_EARLY_CAREER_RE.test(job.title || '') ? 'Internship' : 'Full-time',
    skills: (job.departments || []).map((d) => d.name).filter(Boolean).slice(0, 3),
    postedAt: job.updated_at || null,
    applyUrl: job.absolute_url,
  }));
};

const fetchLeverBoard = async ({ slug, company }) => {
  const data = await fetchJsonSafe(`https://api.lever.co/v0/postings/${slug}?mode=json`);
  const jobs = Array.isArray(data) ? data : [];

  const matched = jobs.filter((j) => INTERN_OR_EARLY_CAREER_RE.test(j.text || ''));

  return matched.slice(0, 8).map((job) => ({
    id: `ext-lever-${slug}-${job.id}`,
    source: 'Lever',
    isExternal: true,
    title: job.text,
    companyName: company,
    location: job.categories?.location || 'Multiple Locations',
    jobType: INTERN_OR_EARLY_CAREER_RE.test(job.text || '') ? 'Internship' : 'Full-time',
    skills: [job.categories?.team, job.categories?.department].filter(Boolean).slice(0, 3),
    postedAt: job.createdAt ? new Date(job.createdAt).toISOString() : null,
    applyUrl: job.hostedUrl,
  }));
};

const fetchArbeitnowJobs = async () => {
  const data = await fetchJsonSafe('https://www.arbeitnow.com/api/job-board-api');
  const jobs = Array.isArray(data?.data) ? data.data : [];

  const filtered = jobs.filter(
    (j) =>
      TECH_ROLE_RE.test(j.title || '') &&
      (INTERN_OR_EARLY_CAREER_RE.test(j.title || '') ||
        /\b(junior|working student|werkstudent|entry)\b/i.test(j.title || ''))
  );

  return filtered.slice(0, 12).map((job) => ({
    id: `ext-arbeitnow-${job.slug}`,
    source: 'Arbeitnow',
    isExternal: true,
    title: job.title,
    companyName: job.company_name || 'Tech Employer',
    location: job.remote ? `${job.location || 'Remote'} (Remote)` : job.location || 'Remote',
    jobType: INTERN_OR_EARLY_CAREER_RE.test(job.title || '') ? 'Internship' : 'Full-time',
    skills: Array.isArray(job.tags) ? job.tags.slice(0, 4) : [],
    postedAt: job.created_at ? new Date(job.created_at * 1000).toISOString() : null,
    applyUrl: job.url,
  }));
};

const fetchRemotiveJobs = async () => {
  const data = await fetchJsonSafe(
    'https://remotive.com/api/remote-jobs?category=software-dev&limit=20'
  );
  const jobs = Array.isArray(data?.jobs) ? data.jobs : [];

  return jobs
    .filter((j) => TECH_ROLE_RE.test(j.title || ''))
    .slice(0, 10)
    .map((job) => ({
      id: `ext-remotive-${job.id}`,
      source: 'Remotive',
      isExternal: true,
      title: job.title,
      companyName: job.company_name || 'Remote Company',
      location: job.candidate_required_location || 'Remote',
      jobType: INTERN_OR_EARLY_CAREER_RE.test(job.title || '') ? 'Internship' : 'Full-time',
      skills: Array.isArray(job.tags) ? job.tags.slice(0, 4) : [],
      postedAt: job.publication_date || null,
      applyUrl: job.url,
    }));
};

const syncExternalJobs = async ({ force = false } = {}) => {
  const isFresh =
    !force &&
    cache.lastSyncedAt &&
    Date.now() - cache.lastSyncedAt.getTime() < CACHE_TTL_MS &&
    cache.jobs.length > 0;

  if (isFresh) {
    return cache;
  }

  if (inFlightSync) {
    return inFlightSync;
  }

  inFlightSync = (async () => {
    const tasks = [
      { name: 'Google Careers', fn: fetchGoogleCareers },
      { name: 'Microsoft Careers', fn: fetchMicrosoftCareers },
      { name: 'Amazon Jobs', fn: fetchAmazonJobs },
      ...GREENHOUSE_BOARDS.map((b) => ({ name: b.company, fn: () => fetchGreenhouseBoard(b) })),
      ...LEVER_BOARDS.map((b) => ({ name: b.company, fn: () => fetchLeverBoard(b) })),
      { name: 'Arbeitnow', fn: fetchArbeitnowJobs },
      { name: 'Remotive', fn: fetchRemotiveJobs },
    ];

    const settled = await Promise.allSettled(tasks.map((t) => t.fn()));
    const combined = [];
    const activeSources = [];

    settled.forEach((result, idx) => {
      if (result.status === 'fulfilled' && Array.isArray(result.value) && result.value.length > 0) {
        activeSources.push({ name: tasks[idx].name, count: result.value.length });
        combined.push(...result.value);
      }
    });

    // Deduplicate by normalized title + companyName
    const seen = new Set();
    const uniqueJobs = [];
    for (const job of combined) {
      const key = `${job.companyName.toLowerCase()}::${job.title.toLowerCase()}`;
      if (!seen.has(key) && job.applyUrl) {
        seen.add(key);
        uniqueJobs.push(job);
      }
    }

    // Prioritize top flagship tech companies and internships near the top while keeping fresh order
    const priorityOrder = ['Google', 'Microsoft', 'Amazon', 'Databricks', 'Stripe', 'Coinbase', 'Spotify', 'Figma', 'Cloudflare', 'Airbnb', 'Discord'];
    uniqueJobs.sort((a, b) => {
      const aPri = priorityOrder.indexOf(a.companyName);
      const bPri = priorityOrder.indexOf(b.companyName);
      if (aPri !== -1 && bPri !== -1) return aPri - bPri;
      if (aPri !== -1) return -1;
      if (bPri !== -1) return 1;
      return 0;
    });

    if (uniqueJobs.length > 0 || cache.jobs.length === 0) {
      cache = {
        jobs: uniqueJobs,
        lastSyncedAt: new Date(),
        sources: activeSources,
      };
      emitToRole('student', 'external-jobs:updated', {
        count: uniqueJobs.length,
        lastSyncedAt: cache.lastSyncedAt.toISOString(),
      });
    }

    return cache;
  })();

  try {
    return await inFlightSync;
  } finally {
    inFlightSync = null;
  }
};

const startExternalJobsScheduler = () => {
  // Warm up cache shortly after server boot and refresh periodically
  setTimeout(() => {
    syncExternalJobs({ force: true }).catch(() => {});
  }, 1500);

  return setInterval(() => {
    syncExternalJobs({ force: true }).catch(() => {});
  }, CACHE_TTL_MS);
};

module.exports = {
  syncExternalJobs,
  startExternalJobsScheduler,
};
