export interface DiffFile {
  path: string;
  status: 'added' | 'deleted' | 'modified' | 'renamed';
  additions: number;
  deletions: number;
  /** The file's section of the unified diff. */
  patch: string;
}

/** Splits a unified diff (`git diff` / GitHub `.diff`) into per-file sections. */
export function parseDiff(diff: string): DiffFile[] {
  const files: DiffFile[] = [];
  const sections = diff.split(/^diff --git /m).slice(1);

  for (const section of sections) {
    const header = section.slice(0, section.indexOf('\n'));
    const match = /^a\/(.+?) b\/(.+)$/.exec(header);
    if (!match) continue;
    const [, from, to] = match;

    let additions = 0;
    let deletions = 0;
    for (const line of section.split('\n')) {
      if (line.startsWith('+') && !line.startsWith('+++')) additions++;
      else if (line.startsWith('-') && !line.startsWith('---')) deletions++;
    }

    const status = /^new file mode/m.test(section)
      ? 'added'
      : /^deleted file mode/m.test(section)
        ? 'deleted'
        : from !== to
          ? 'renamed'
          : 'modified';

    files.push({ path: to, status, additions, deletions, patch: `diff --git ${section}` });
  }
  return files;
}

/** Keeps the diff inside a character budget, favouring the most-changed files. */
export function budgetDiff(files: DiffFile[], maxChars: number): { text: string; included: DiffFile[]; omitted: string[] } {
  const ranked = [...files].sort((a, b) => b.additions + b.deletions - (a.additions + a.deletions));
  const included: DiffFile[] = [];
  const omitted: string[] = [];
  let used = 0;
  for (const f of ranked) {
    if (used + f.patch.length <= maxChars) {
      included.push(f);
      used += f.patch.length;
    } else {
      omitted.push(f.path);
    }
  }
  return { text: included.map((f) => f.patch).join('\n'), included, omitted };
}
