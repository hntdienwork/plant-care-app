import { describe, expect, it } from 'vitest';
import vercelConfig from '../vercel.json';

describe('vercel.json', () => {
  it('rewrite mọi đường dẫn về /index.html (SPA fallback)', () => {
    expect(vercelConfig.rewrites).toContainEqual({ source: '/(.*)', destination: '/index.html' });
  });

  it('build bằng npm run build, output dist', () => {
    expect(vercelConfig.buildCommand).toBe('npm run build');
    expect(vercelConfig.outputDirectory).toBe('dist');
  });
});
