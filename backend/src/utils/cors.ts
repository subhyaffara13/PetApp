/**
 * Shared dynamic CORS origin validator for HTTP (Express) and WebSocket (Socket.IO) servers.
 */
const STATIC_ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'https://petsos.com',
  'https://www.petsos.com',
  'https://app.petsos.com',
  'https://api.petsos.com',
];

export function isOriginAllowed(origin: string | undefined): boolean {
  if (!origin) return true;
  const cleanOrigin = origin.replace(/\/+$/, '');

  const envOrigins = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (
    STATIC_ALLOWED_ORIGINS.includes(cleanOrigin) ||
    envOrigins.includes(cleanOrigin)
  ) {
    return true;
  }

  // Strict subdomain match for petsos.com (prevents evil-petsos.com)
  if (/^https:\/\/[a-zA-Z0-9-]+\.petsos\.com$/.test(cleanOrigin)) {
    return true;
  }

  // Google Cloud Run URLs (e.g. https://service-hash-ew.a.run.app or .europe-west1.run.app)
  if (/^https:\/\/([a-zA-Z0-9-]+\.)+run\.app$/.test(cleanOrigin)) {
    return true;
  }

  // Development-only localhost/loopback access
  if (process.env.NODE_ENV !== 'production') {
    if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(cleanOrigin)) {
      return true;
    }
  }

  return false;
}

export function corsOriginValidator(
  origin: string | undefined,
  callback: (err: Error | null, allow?: boolean) => void,
): void {
  callback(null, isOriginAllowed(origin));
}
