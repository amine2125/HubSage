import { describe, it, expect, vi } from 'vitest';
import { GitHubService } from '@/server/services/github';

// Mock Octokit
vi.mock('octokit', () => {
  return {
    Octokit: vi.fn().mockImplementation(function() {
      return {
        rest: {
          repos: {
            get: vi.fn().mockResolvedValue({
              data: {
                id: 123,
                name: 'test-repo',
                full_name: 'owner/test-repo',
                default_branch: 'main',
                description: 'desc',
                url: 'url'
              }
            }),
            downloadZipballArchive: vi.fn().mockResolvedValue({
              data: new ArrayBuffer(8)
            })
          }
        }
      };
    })
  };
});

describe('GitHubService', () => {
  const service = new GitHubService('fake-token');

  it('should correctly identify code files', () => {
    expect(service.isCodeFile('test.ts')).toBe(true);
    expect(service.isCodeFile('image.png')).toBe(false);
    expect(service.isCodeFile('README.md')).toBe(true);
  });

  it('should fetch repo metadata', async () => {
    const meta = await service.getRepoMetadata('owner', 'repo');
    expect(meta.id).toBe(123);
    expect(meta.name).toBe('test-repo');
  });
});
