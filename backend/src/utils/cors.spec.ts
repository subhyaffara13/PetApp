import { isOriginAllowed } from './cors';

describe('CORS Origin Validator', () => {
  const origEnv = process.env.NODE_ENV;
  const origCors = process.env.CORS_ORIGINS;

  afterEach(() => {
    process.env.NODE_ENV = origEnv;
    process.env.CORS_ORIGINS = origCors;
  });

  it('allows Cloud Run multi-label subdomains in production', () => {
    process.env.NODE_ENV = 'production';
    expect(isOriginAllowed('https://petsos-abc123-ew.a.run.app')).toBe(true);
    expect(isOriginAllowed('https://petapp-abc123.europe-west1.run.app')).toBe(true);
    expect(isOriginAllowed('https://evilrun.app')).toBe(false);
  });

  it('allows petsos.com subdomains and blocks lookalike domains', () => {
    process.env.NODE_ENV = 'production';
    expect(isOriginAllowed('https://app.petsos.com')).toBe(true);
    expect(isOriginAllowed('https://evil-petsos.com')).toBe(false);
    expect(isOriginAllowed('http://localhost:5173')).toBe(true);
    expect(isOriginAllowed('http://localhost:9999')).toBe(false);
  });

  it('honors CORS_ORIGINS environment variable', () => {
    process.env.NODE_ENV = 'production';
    process.env.CORS_ORIGINS = 'https://custom.example.com/';
    expect(isOriginAllowed('https://custom.example.com')).toBe(true);
  });
});
