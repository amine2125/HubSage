import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { decrypt, encrypt, verifyGitHubSignature } from '@/server/crypto';
import { isIndexable, normalizeZipPath } from '@/server/rag/files';

describe('verifyGitHubSignature', () => {
  const secret = 'a-long-webhook-secret';
  const body = '{"action":"opened"}';
  const sign = (s: string) => `sha256=${createHmac('sha256', s).update(body).digest('hex')}`;

  it('accepts a valid signature', () => {
    expect(verifyGitHubSignature(secret, body, sign(secret))).toBe(true);
  });
  it('rejects a wrong secret, a tampered body and a missing header', () => {
    expect(verifyGitHubSignature(secret, body, sign('other'))).toBe(false);
    expect(verifyGitHubSignature(secret, `${body} `, sign(secret))).toBe(false);
    expect(verifyGitHubSignature(secret, body, null)).toBe(false);
  });
  it('never validates when the secret is unset, even for an empty-key signature', () => {
    expect(verifyGitHubSignature('', body, sign(''))).toBe(false);
    expect(verifyGitHubSignature(undefined, body, sign(''))).toBe(false);
  });
});

describe('token encryption', () => {
  it('round-trips and detects tampering', () => {
    const enc = encrypt('gho_secret', 'x'.repeat(32));
    expect(enc).not.toContain('gho_secret');
    expect(decrypt(enc, 'x'.repeat(32))).toBe('gho_secret');
    expect(() => decrypt(enc, 'y'.repeat(32))).toThrow();
  });
});

describe('repository file filtering', () => {
  it('strips the zipball root and blocks traversal', () => {
    expect(normalizeZipPath('owner-repo-abc123/src/index.ts')).toBe('src/index.ts');
    expect(normalizeZipPath('root/../../etc/passwd')).toBeNull();
    expect(normalizeZipPath('root/')).toBeNull();
  });
  it('skips vendored, generated and oversized files', () => {
    expect(isIndexable('src/app.ts', 100)).toBe(true);
    expect(isIndexable('node_modules/x/index.js', 100)).toBe(false);
    expect(isIndexable('package-lock.json', 100)).toBe(false);
    expect(isIndexable('dist/app.min.js', 100)).toBe(false);
    expect(isIndexable('logo.png', 100)).toBe(false);
    expect(isIndexable('src/huge.ts', 10_000_000)).toBe(false);
    expect(isIndexable('Dockerfile', 50)).toBe(true);
  });
});
