// Shared helpers for media URLs (used by client + review controllers).

const baseUrl = () =>
  (process.env.BACKEND_URL || process.env.API_URL || process.env.VITE_BACKEND_URL || `http://localhost:${process.env.PORT || 5003}`).replace(/\/+$/, '');

// Relative path -> absolute URL for API responses. External URLs, data/blob URIs and
// logo-text: markers are returned untouched.
const buildUrl = (val) => {
  if (!val || typeof val !== 'string') return val;
  if (/^(https?:|data:|blob:|logo-text:)/i.test(val)) return val;
  return `${baseUrl()}${val.startsWith('/') ? val : `/${val}`}`;
};

// Absolute URL -> portable relative path for storage. Only our own origins are stripped;
// external URLs (YouTube etc.) and logo-text: markers are kept as they are.
const OWN_ORIGIN = /^https?:\/\/(?:api\.elipsestudio\.com|elipsestudio\.com|localhost(?::\d+)?|127\.0\.0\.1(?::\d+)?)/i;
const normalize = (val) => {
  if (!val || typeof val !== 'string') return val;
  const trimmed = val.trim();
  if (trimmed.startsWith('logo-text:')) return trimmed;
  return trimmed.replace(OWN_ORIGIN, '');
};

const parseId = (raw) => {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
};

// Consistent error responses: {status,message} throws -> that status; Prisma P2025 -> 404.
const handleError = (res, e) => {
  if (e?.status && e?.message) return res.status(e.status).json({ message: e.message });
  if (e?.code === 'P2025') return res.status(404).json({ message: 'Record not found' });
  return res.status(500).json({ message: e?.message || 'Server error' });
};

module.exports = { baseUrl, buildUrl, normalize, parseId, handleError };
