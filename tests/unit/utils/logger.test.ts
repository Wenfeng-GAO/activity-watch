import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { createFileLogger } from '../../../src/lib/utils/logger';
import { buildAppDataPaths } from '../../../src/lib/utils/paths';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map((tempDir) => rm(tempDir, { recursive: true, force: true })),
  );
});

describe('file logger', () => {
  it('creates the logs directory and appends plain-text entries', async () => {
    const tempDir = await mkdtemp(path.join(tmpdir(), 'activity-watch-logger-'));
    tempDirs.push(tempDir);

    const appPaths = buildAppDataPaths(tempDir);
    const logger = createFileLogger({
      logsDir: appPaths.logsDir,
      now: () => new Date('2026-03-12T08:00:00.000Z'),
    });

    await logger.log('scheduler started');
    await logger.log('capture queued');

    const content = await readFile(logger.logFilePath, 'utf8');

    expect(logger.logFilePath).toBe(path.join(appPaths.logsDir, 'activity-watch.log'));
    expect(content).toBe(
      '[2026-03-12T08:00:00.000Z] scheduler started\n[2026-03-12T08:00:00.000Z] capture queued\n',
    );
  });
});
