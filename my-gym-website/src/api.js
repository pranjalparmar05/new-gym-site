function normalizeApiBaseUrl(value) {
  const trimmed = (value || '').trim().replace(/^['"]+|['"]+$/g, '');
  const markdownMatch = trimmed.match(/^\[[^\]]*\]\((https?:\/\/[^)\s]+)\)$/i);
  const unwrapped = markdownMatch ? markdownMatch[1] : trimmed;
  return unwrapped
    .replace(/^[('"]+|[)'"]+$/g, '')
    .replace(/\/+$/, '');
}

const rawApiBaseUrl =
  import.meta.env.VITE_API_BASE_URL || 'https://pulse-fitness-api.onrender.com';

export const API_BASE_URL = normalizeApiBaseUrl(rawApiBaseUrl);