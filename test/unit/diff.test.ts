import { describe, expect, it } from 'vitest';
import { budgetDiff, parseDiff } from '@/server/analysis/diff';

const DIFF = `diff --git a/src/a.ts b/src/a.ts
index 1..2 100644
--- a/src/a.ts
+++ b/src/a.ts
@@ -1,2 +1,3 @@
 const a = 1;
-const b = 2;
+const b = 3;
+const c = 4;
diff --git a/src/new.ts b/src/new.ts
new file mode 100644
--- /dev/null
+++ b/src/new.ts
@@ -0,0 +1 @@
+export {};
diff --git a/old.ts b/renamed.ts
similarity index 100%
rename from old.ts
rename to renamed.ts
`;

describe('parseDiff', () => {
  it('splits files and counts changes', () => {
    const files = parseDiff(DIFF);
    expect(files.map((f) => [f.path, f.status, f.additions, f.deletions])).toEqual([
      ['src/a.ts', 'modified', 2, 1],
      ['src/new.ts', 'added', 1, 0],
      ['renamed.ts', 'renamed', 0, 0],
    ]);
  });

  it('keeps the largest files within budget', () => {
    const files = parseDiff(DIFF);
    const { included, omitted } = budgetDiff(files, files[0].patch.length + 10);
    expect(included.map((f) => f.path)).toEqual(['src/a.ts']);
    expect(omitted).toContain('src/new.ts');
  });
});
