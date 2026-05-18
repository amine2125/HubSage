import { Octokit } from 'octokit';

export interface RepoMetadata {
  id: number;
  name: string;
  fullName: string;
  defaultBranch: string;
  description: string | null;
  url: string;
}

export interface FileContent {
  path: string;
  content: string;
  sha: string;
}

export class GitHubService {
  private octokit: Octokit;

  constructor(accessToken: string) {
    this.octokit = new Octokit({ auth: accessToken });
  }

  async getRepoMetadata(owner: string, repo: string): Promise<RepoMetadata> {
    const { data } = await this.octokit.rest.repos.get({ owner, repo });
    return {
      id: data.id,
      name: data.name,
      fullName: data.full_name,
      defaultBranch: data.default_branch,
      description: data.description,
      url: data.html_url,
    };
  }

  async getFileTree(owner: string, repo: string, branch: string = 'main') {
    const { data } = await this.octokit.rest.git.getTree({
      owner,
      repo,
      tree_sha: branch,
      recursive: 'true',
    });
    
    // Filter out directories and non-code files (simple extension check)
    return data.tree.filter(item => 
      item.type === 'blob' && 
      this.isCodeFile(item.path || '')
    );
  }

  async downloadRepo(owner: string, repo: string, ref: string = 'main'): Promise<Buffer> {
    const { data } = await this.octokit.rest.repos.downloadZipballArchive({
      owner,
      repo,
      ref,
    });
    return Buffer.from(data as ArrayBuffer);
  }

  isCodeFile(path: string): boolean {
    const codeExtensions = [
      '.ts', '.tsx', '.js', '.jsx', '.py', '.go', '.rs', '.cpp', '.c', 
      '.java', '.php', '.rb', '.swift', '.kt', '.cs', '.md'
    ];
    return codeExtensions.some(ext => path.endsWith(ext));
  }
}
