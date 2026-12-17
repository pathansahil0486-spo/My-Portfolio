/**
 * Resolves image / media paths safely across local Vite dev and split Vercel + Render production.
 * Existing /images/... and external http(s) URLs are preserved untouched.
 * Newly uploaded /uploads/... files route to VITE_API_URL when configured.
 */
export const resolveMediaUrl = (url, fallback = '') => {
  const target = url || fallback;
  if (!target) return '';

  if (
    target.startsWith('http://') ||
    target.startsWith('https://') ||
    target.startsWith('blob:') ||
    target.startsWith('data:')
  ) {
    return target;
  }

  const apiBase = import.meta.env.VITE_API_URL
    ? import.meta.env.VITE_API_URL.replace(/\/$/, '')
    : '';

  if (apiBase && (target.startsWith('/uploads/') || target.startsWith('/api/media/'))) {
    return `${apiBase}${target}`;
  }

  return target;
};
