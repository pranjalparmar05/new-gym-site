function normalizeApiBaseUrl(value) {
  let cleaned = (value || '').trim().replace(/^['"]+|['"]+$/g, '');
  if (!cleaned) return '';

  // Unwrap markdown link syntax like [https://example.com](https://example.com)
  const markdownMatch = cleaned.match(/^\[[^\]]*\]\((https?:\/\/[^)\s]+)\)\/?$/i);
  if (markdownMatch) {
    cleaned = markdownMatch[1];
  }

  cleaned = cleaned.replace(/^[('"]+|[)'"]+$/g, '').replace(/\/+$/, '');

  // Prepend protocol if user pasted a bare hostname like gym-api.onrender.com
  if (cleaned && !/^https?:\/\//i.test(cleaned)) {
    const isLocal = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(cleaned);
    cleaned = `${isLocal ? 'http' : 'https'}://${cleaned}`;
  }

  // Ensure base URL does not end with /api since callers append /api/...
  return cleaned.replace(/\/api$/i, '').replace(/\/+$/, '');
}

const rawApiBaseUrl =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://127.0.0.1:8000' : '');

export const API_BASE_URL = normalizeApiBaseUrl(rawApiBaseUrl);

if (import.meta.env.PROD && !API_BASE_URL) {
  console.error(
    'VITE_API_BASE_URL is not configured. Set VITE_API_BASE_URL to your Render backend URL in Vercel Environment Variables.'
  );
}

export function apiUrl(path = '') {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}
