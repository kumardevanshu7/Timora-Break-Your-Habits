/**
 * Resolves public/ static asset paths consistently using Vite's `BASE_URL`
 * (works in Vite dev/build, Capacitor Android WebView, and Node unit tests).
 */
export function assetUrl(relPath: string): string {
  const base =
    typeof import.meta !== 'undefined' &&
    typeof import.meta.env?.BASE_URL === 'string' &&
    import.meta.env.BASE_URL.length > 0
      ? import.meta.env.BASE_URL
      : './';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${relPath.replace(/^\/+/, '')}`;
}
