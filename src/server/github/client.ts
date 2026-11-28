import { Octokit } from 'octokit';

export interface RepoMetadata {
  githubId: number;
  owner: string;
  name: string;
  fullName: string;
  description: string | null;
  url: string;
  defaultBranch: string;
  private: boolean;
}

export interface PullSummary {
  number: number;
  title: string;
  authorLogin: string | null;
  url: string;
  headSha: string;
  baseSha: string;
  state: string;
  openedAt: string;
}

export interface PullDetail extends PullSummary {
  additions: number;
  deletions: number;
  changedFiles: number;
}

const MAX_DIFF_BYTES = 400_000;

export class GitHubClient {
  private readonly octokit: Octokit;

  constructor(token?: string | null) {
    this.octokit = new Octokit({ auth: token ?? undefined, userAgent: 'hubsage' });
  }

  async repo(owner: string, name: string): Promise<RepoMetadata> {
    const { data } = await this.octokit.rest.repos.get({ owner, repo: name });
    return {
      githubId: data.id,
      owner: data.owner.login,
      name: data.name,
      fullName: data.full_name,
      description: data.description,
      url: data.html_url,
      defaultBranch: data.default_branch,
      private: data.private,
    };
  }

  async headSha(owner: string, name: string, branch: string): Promise<string> {
    const { data } = await this.octokit.rest.repos.getBranch({ owner, repo: name, branch });
    return data.commit.sha;
  }

  async zipball(owner: string, name: string, ref: string): Promise<Buffer> {
    const { data } = await this.octokit.rest.repos.downloadZipballArchive({ owner, repo: name, ref });
    return Buffer.from(data as ArrayBuffer);
  }

  async openPulls(owner: string, name: string, limit = 20): Promise<PullSummary[]> {
    const { data } = await this.octokit.rest.pulls.list({
      owner,
      repo: name,
      state: 'open',
      sort: 'updated',
      direction: 'desc',
      per_page: Math.min(limit, 100),
    });
    return data.map((pr) => ({
      number: pr.number,
      title: pr.title,
      authorLogin: pr.user?.login ?? null,
      url: pr.html_url,
      headSha: pr.head.sha,
      baseSha: pr.base.sha,
      state: pr.draft ? 'draft' : pr.state,
      openedAt: pr.created_at,
    }));
  }

  async pull(owner: string, name: string, number: number): Promise<PullDetail> {
    const { data: pr } = await this.octokit.rest.pulls.get({ owner, repo: name, pull_number: number });
    return {
      number: pr.number,
      title: pr.title,
      authorLogin: pr.user?.login ?? null,
      url: pr.html_url,
      headSha: pr.head.sha,
      baseSha: pr.base.sha,
      state: pr.merged ? 'merged' : pr.draft ? 'draft' : pr.state,
      openedAt: pr.created_at,
      additions: pr.additions,
      deletions: pr.deletions,
      changedFiles: pr.changed_files,
    };
  }

  /** Unified diff of a pull request, truncated to a safe size. */
  async diff(owner: string, name: string, number: number): Promise<string> {
    const res = await this.octokit.rest.pulls.get({
      owner,
      repo: name,
      pull_number: number,
      mediaType: { format: 'diff' },
    });
    const text = String(res.data as unknown);
    return text.length > MAX_DIFF_BYTES ? text.slice(0, MAX_DIFF_BYTES) : text;
  }
}
