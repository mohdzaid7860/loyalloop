/**
 * Returns the deployed app's base URL without a trailing slash.
 * Works identically on localhost (http://localhost:4200) and on
 * subpath hosts like GitHub Pages (https://user.github.io/loyalloop).
 */
export function getAppBaseUrl(fallback = 'https://loyalloop.app'): string {
  if (typeof document !== 'undefined') {
    const baseEl = document.querySelector('base');
    if (baseEl && baseEl.href) {
      return baseEl.href.replace(/\/+$/, '');
    }
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, '');
  }
  return fallback.replace(/\/+$/, '');
}

export function buildAppUrl(path: string, fallback = 'https://loyalloop.app'): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${getAppBaseUrl(fallback)}${cleanPath}`;
}
