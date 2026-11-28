export interface RepoRef {
  owner: string;
  name: string;
}

// GitHub owner: 1-39 alphanumerics or single hyphens. Repo: letters, digits, '.', '-', '_'.
const OWNER = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;
const NAME = /^[A-Za-z0-9._-]{1,100}$/;

/**
 * Accepts `owner/repo`, `github.com/owner/repo` and `https://github.com/owner/repo(.git)(/…)`.
 * Anything else is rejected, so user input never reaches an arbitrary host.
 */
export function parseRepoRef(input: string): RepoRef | null {
  let value = input.trim();
  if (!value || value.length > 300) return null;

  value = value.replace(/^https?:\/\//i, '').replace(/^www\./i, '');
  if (/^github\.com\//i.test(value)) value = value.slice('github.com/'.length);
  else if (value.includes('.') && value.split('/')[0].includes('.')) return null; // another host

  const [owner, rawName] = value.split(/[/?#]/).filter(Boolean);
  if (!owner || !rawName) return null;
  const name = rawName.replace(/\.git$/i, '');
  if (!OWNER.test(owner) || !NAME.test(name) || name === '.' || name === '..') return null;
  return { owner, name };
}
