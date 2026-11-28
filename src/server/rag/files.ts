const LANGUAGES: Record<string, string> = {
  ts: 'TypeScript', tsx: 'TypeScript', js: 'JavaScript', jsx: 'JavaScript', mjs: 'JavaScript', cjs: 'JavaScript',
  py: 'Python', go: 'Go', rs: 'Rust', java: 'Java', kt: 'Kotlin', swift: 'Swift', rb: 'Ruby', php: 'PHP',
  cs: 'C#', c: 'C', h: 'C', cpp: 'C++', hpp: 'C++', cc: 'C++', scala: 'Scala', dart: 'Dart', ex: 'Elixir',
  exs: 'Elixir', vue: 'Vue', svelte: 'Svelte', sql: 'SQL', sh: 'Shell', md: 'Markdown', mdx: 'Markdown',
  prisma: 'Prisma', graphql: 'GraphQL', proto: 'Protobuf', yml: 'YAML', yaml: 'YAML', toml: 'TOML',
  tf: 'Terraform', css: 'CSS', scss: 'SCSS',
};

const SPECIAL_FILES = new Set(['Dockerfile', 'Makefile', 'docker-compose.yml', 'package.json', 'pyproject.toml']);

const IGNORED_SEGMENTS = new Set([
  'node_modules', 'vendor', 'dist', 'build', 'out', '.next', '.nuxt', 'coverage', '.git', '__pycache__',
  '.venv', 'venv', 'target', 'bin', 'obj', '.idea', '.vscode', 'Pods', '.turbo', '.cache',
]);

const IGNORED_FILES = /(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|poetry\.lock|Cargo\.lock|go\.sum|composer\.lock)$|\.min\.(js|css)$|\.map$|\.snap$/;

export const MAX_FILE_BYTES = 256 * 1024;
export const MAX_FILES = 4000;

export function languageOf(path: string): string | null {
  const base = path.split('/').pop() ?? path;
  if (base === 'Dockerfile') return 'Dockerfile';
  if (base === 'Makefile') return 'Makefile';
  const ext = base.includes('.') ? base.split('.').pop()!.toLowerCase() : '';
  return LANGUAGES[ext] ?? null;
}

/** Whether a repository path is worth indexing. */
export function isIndexable(path: string, sizeBytes: number): boolean {
  if (!path || sizeBytes === 0 || sizeBytes > MAX_FILE_BYTES) return false;
  if (path.split('/').some((seg) => IGNORED_SEGMENTS.has(seg))) return false;
  if (IGNORED_FILES.test(path)) return false;
  const base = path.split('/').pop() ?? '';
  return SPECIAL_FILES.has(base) || languageOf(path) !== null;
}

/** Heuristic binary check: NUL bytes in the first 8 KB. */
export function looksBinary(buf: Buffer): boolean {
  return buf.subarray(0, 8192).includes(0);
}

/**
 * Strips the `owner-repo-sha/` root folder GitHub zipballs add, and rejects
 * absolute or parent-relative entries (zip-slip).
 */
export function normalizeZipPath(entryName: string): string | null {
  const parts = entryName.replace(/\\/g, '/').split('/').slice(1);
  if (parts.length === 0 || parts.some((p) => p === '..' || p === '')) return null;
  return parts.join('/');
}
