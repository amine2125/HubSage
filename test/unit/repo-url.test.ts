import { describe, expect, it } from 'vitest';
import { parseRepoRef } from '@/server/github/repo-url';

describe('parseRepoRef', () => {
  it.each([
    ['https://github.com/vercel/next.js', 'vercel', 'next.js'],
    ['https://github.com/vercel/next.js.git', 'vercel', 'next.js'],
    ['github.com/amine2125/HubSage/tree/main/src', 'amine2125', 'HubSage'],
    ['  owner/repo  ', 'owner', 'repo'],
    ['http://www.github.com/a-b/c_d', 'a-b', 'c_d'],
  ])('accepts %s', (input, owner, name) => {
    expect(parseRepoRef(input)).toEqual({ owner, name });
  });

  it.each([
    '',
    'https://gitlab.com/owner/repo',
    'https://evil.example/github.com/owner/repo',
    'owner',
    'https://github.com/-bad/repo',
    'https://github.com/owner/..',
    'https://github.com/own er/repo',
    `https://github.com/${'a'.repeat(40)}/repo`,
  ])('rejects %s', (input) => {
    expect(parseRepoRef(input)).toBeNull();
  });
});
