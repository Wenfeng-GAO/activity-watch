import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { createDefaultSettings } from '../../../src/lib/domain/config.js';
import { createActivitiesRepository } from '../../../src/lib/storage/activities-repository.js';
import { createAppSettingsRepository } from '../../../src/lib/storage/app-settings-repository.js';
import { openDatabase } from '../../../src/lib/storage/db.js';
import { createDailySummariesRepository } from '../../../src/lib/storage/daily-summaries-repository.js';
import { createSamplesRepository } from '../../../src/lib/storage/samples-repository.js';
import {
  ACTIVITY_WATCH_E2E_FIXTURE_ENV_VAR,
  createActivityWatchFixtureProvider,
  loadActivityWatchE2eFixture,
  seedActivityWatchE2eFixture,
  type ActivityWatchE2eFixture,
} from '../../../src/main/index.js';

describe('activity watch e2e fixture mode', () => {
  const openDatabases: Array<ReturnType<typeof openDatabase>> = [];
  const tempDirs: string[] = [];

  afterEach(async () => {
    for (const db of openDatabases.splice(0)) {
      db.close();
    }

    await Promise.all(
      tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })),
    );
  });

  it('loads fixture configuration from the configured env file', async () => {
    const fixtureFileDir = await mkdtemp(path.join(tmpdir(), 'aw-e2e-fixture-'));
    tempDirs.push(fixtureFileDir);

    const fixture: ActivityWatchE2eFixture = {
      provider: {
        responses: [
          {
            screenshotPath: 'screenshots/2026-03-13/sample-1.png',
            rawText: '{"category":"coding"}',
          },
        ],
      },
      seed: {
        samples: [
          {
            id: 'sample-1',
            status: 'captured',
            capturedAt: '2026-03-13T09:00:00.000Z',
            captureSource: 'scheduler',
            imagePath: 'screenshots/2026-03-13/sample-1.png',
            screenshotBody: 'fixture-image',
            analysisStatus: 'pending',
          },
        ],
      },
    };
    const fixtureFile = path.join(fixtureFileDir, 'fixture.json');
    await writeFile(fixtureFile, JSON.stringify(fixture, null, 2), 'utf8');

    await expect(
      loadActivityWatchE2eFixture({
        env: {
          [ACTIVITY_WATCH_E2E_FIXTURE_ENV_VAR]: fixtureFile,
        },
      }),
    ).resolves.toEqual(fixture);
  });

  it('returns deterministic analysis responses without calling a real provider', async () => {
    const provider = createActivityWatchFixtureProvider({
      provider: {
        responses: [
          {
            screenshotPath: 'screenshots/2026-03-13/sample-1.png',
            provider: 'fixture-provider',
            model: 'fixture-vision-model',
            rawText:
              '{"primary_activity":"Coding","category":"coding","subject":"fixture"}',
          },
        ],
      },
    });

    await expect(
      provider.analyzeScreenshot({
        system: 'Return JSON only.',
        user: 'Frontmost app: Code',
        screenshot: {
          path: '/tmp/activity-watch/screenshots/2026-03-13/sample-1.png',
          mediaType: 'image/png',
          bytes: Buffer.from('fixture-image'),
        },
        context: {
          capturedAt: '2026-03-13T09:00:00.000Z',
          frontmostApp: 'Code',
          windowTitle: 'activity-watch',
        },
      }),
    ).resolves.toEqual({
      provider: 'fixture-provider',
      model: 'fixture-vision-model',
      rawText:
        '{"primary_activity":"Coding","category":"coding","subject":"fixture"}',
    });
  });

  it('seeds deterministic settings, repository rows, and fixture files into a real workspace', async () => {
    const appDataDir = await mkdtemp(path.join(tmpdir(), 'aw-e2e-workspace-'));
    tempDirs.push(appDataDir);

    const db = openDatabase(path.join(appDataDir, 'data', 'activity-watch.sqlite'));
    openDatabases.push(db);

    const settingsRepository = createAppSettingsRepository(db);
    const samplesRepository = createSamplesRepository(db);
    const activitiesRepository = createActivitiesRepository(db);
    const dailySummariesRepository = createDailySummariesRepository(db);
    const seededSettings = {
      ...createDefaultSettings(),
      captureIntervalMinutes: 5,
      excludedApps: ['1Password'],
      modelBaseUrl: 'https://fixture.local/v1',
      visionModel: 'fixture-vision-model',
      summaryModel: 'fixture-summary-model',
      launchAtLogin: true,
    };

    await seedActivityWatchE2eFixture({
      fixture: {
        settings: seededSettings,
        seed: {
          samples: [
            {
              id: 'sample-success-1',
              status: 'captured',
              capturedAt: '2026-03-13T09:00:00.000Z',
              captureSource: 'scheduler',
              imagePath: 'screenshots/2026-03-13/sample-success-1.png',
              screenshotBody: 'fixture-image-success',
              frontmostApp: 'Code',
              windowTitle: 'activity-watch',
              analysisStatus: 'success',
            },
            {
              id: 'sample-skipped-1',
              status: 'skipped',
              capturedAt: '2026-03-13T09:10:00.000Z',
              captureSource: 'scheduler',
              skipReason: 'excluded-app',
              frontmostApp: '1Password',
              windowTitle: 'Vault',
            },
          ],
          activities: [
            {
              id: 'activity-success-1',
              sampleId: 'sample-success-1',
              primaryActivity: 'Coding',
              category: 'coding',
              subject: 'fixture-story',
              summary: 'Seeded from the e2e fixture.',
              confidence: 0.95,
              rawModel: { seeded: true },
              createdAt: '2026-03-13T09:00:01.000Z',
            },
          ],
          summaries: [
            {
              id: 'summary-2026-03-13',
              day: '2026-03-13',
              markdownPath: 'summaries/2026-03-13.md',
              markdown: '# Daily Summary: 2026-03-13\n\n- Seeded summary\n',
              status: 'success',
              generatedAt: '2026-03-13T21:30:00.000Z',
              inputSampleCount: 1,
            },
          ],
        },
      },
      appDataDir,
      settingsRepository,
      samplesRepository,
      activitiesRepository,
      dailySummariesRepository,
    });

    expect(settingsRepository.get()).toEqual(seededSettings);
    expect(samplesRepository.getById('sample-success-1')).toEqual(
      expect.objectContaining({
        status: 'captured',
        analysisStatus: 'success',
        imagePath: path.join(
          appDataDir,
          'screenshots',
          '2026-03-13',
          'sample-success-1.png',
        ),
        frontmostApp: 'Code',
      }),
    );
    expect(samplesRepository.getById('sample-skipped-1')).toEqual(
      expect.objectContaining({
        status: 'skipped',
        skipReason: 'excluded-app',
      }),
    );
    expect(activitiesRepository.listByDay('2026-03-13')).toEqual([
      expect.objectContaining({
        id: 'activity-success-1',
        sampleId: 'sample-success-1',
        category: 'coding',
        subject: 'fixture-story',
        summary: 'Seeded from the e2e fixture.',
      }),
    ]);
    expect(dailySummariesRepository.getByDay('2026-03-13')).toEqual({
      id: 'summary-2026-03-13',
      day: '2026-03-13',
      markdownPath: path.join(appDataDir, 'summaries', '2026-03-13.md'),
      status: 'success',
      generatedAt: '2026-03-13T21:30:00.000Z',
      inputSampleCount: 1,
      rawModel: null,
    });
    await expect(
      readFile(
        path.join(appDataDir, 'screenshots', '2026-03-13', 'sample-success-1.png'),
        'utf8',
      ),
    ).resolves.toBe('fixture-image-success');
    await expect(
      readFile(path.join(appDataDir, 'summaries', '2026-03-13.md'), 'utf8'),
    ).resolves.toContain('Seeded summary');
  });
});
