import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { writeDailySummaryFile } from '../../../src/lib/summary/file';

describe('daily summary file writer', () => {
  const tempDirs: string[] = [];

  afterEach(async () => {
    await Promise.all(
      tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })),
    );
  });

  it('writes one markdown file per day under the summaries directory', async () => {
    const workspaceDir = await mkdtemp(path.join(tmpdir(), 'aw-summary-file-'));
    tempDirs.push(workspaceDir);

    const summariesDir = path.join(workspaceDir, 'summaries');
    const markdown = '# Daily Summary: 2026-03-12\n\n- Activity segments: 2';

    const result = await writeDailySummaryFile({
      summariesDir,
      day: '2026-03-12',
      markdown,
    });

    expect(result).toBe(path.join(summariesDir, '2026-03-12.md'));
    await expect(readFile(result, 'utf8')).resolves.toBe(markdown);
  });

  it('overwrites the existing markdown file when the same day is written again', async () => {
    const workspaceDir = await mkdtemp(path.join(tmpdir(), 'aw-summary-file-'));
    tempDirs.push(workspaceDir);

    const summariesDir = path.join(workspaceDir, 'summaries');
    const day = '2026-03-12';

    await writeDailySummaryFile({
      summariesDir,
      day,
      markdown: '# Daily Summary: 2026-03-12\n\nfirst version',
    });

    const result = await writeDailySummaryFile({
      summariesDir,
      day,
      markdown: '# Daily Summary: 2026-03-12\n\nsecond version',
    });

    expect(result).toBe(path.join(summariesDir, '2026-03-12.md'));
    await expect(readFile(result, 'utf8')).resolves.toBe(
      '# Daily Summary: 2026-03-12\n\nsecond version',
    );
  });
});
