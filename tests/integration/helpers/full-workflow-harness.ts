import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { vi } from 'vitest';

vi.mock('electron', () => ({
  contextBridge: {
    exposeInMainWorld: vi.fn(),
  },
  ipcRenderer: {
    invoke: vi.fn(),
  },
}));

import type { DailyActivityRecord } from '../../../src/lib/storage/activities-repository.js';
import { createActivitiesRepository } from '../../../src/lib/storage/activities-repository.js';
import { openDatabase } from '../../../src/lib/storage/db.js';
import type { DailySummaryRecord } from '../../../src/lib/storage/daily-summaries-repository.js';
import { createDailySummariesRepository } from '../../../src/lib/storage/daily-summaries-repository.js';
import type { SampleRecord } from '../../../src/lib/storage/samples-repository.js';
import { createSamplesRepository } from '../../../src/lib/storage/samples-repository.js';
import {
  ACTIVITY_WATCH_E2E_FIXTURE_ENV_VAR,
  createActivityWatchFixtureProvider,
  createActivityWatchManualCaptureAction,
  createActivityWatchSummaryWriterService,
  createRuntimeActionsIpcParticipant,
  loadActivityWatchE2eFixture,
  processPendingAnalyses,
  seedActivityWatchE2eFixture,
  type ActivityWatchE2eFixture,
  type ProcessPendingAnalysesResult,
  type WriteDailySummaryResult,
} from '../../../src/main/index.js';
import {
  createActivityWatchApi,
  type ActivityWatchApi,
} from '../../../src/preload/index.js';
import { ACTION_IPC_CHANNELS } from '../../../src/shared/ipc.js';

type IpcHandler = (event: unknown, payload?: unknown) => unknown | Promise<unknown>;

type CreateFullWorkflowE2eHarnessOptions = {
  fixture: ActivityWatchE2eFixture;
};

type FullWorkflowResult = {
  capture: SampleRecord;
  analysis: ProcessPendingAnalysesResult;
  summary: WriteDailySummaryResult;
};

export type ActivityWatchFullWorkflowE2eHarness = {
  api: ActivityWatchApi;
  loadedFixture: ActivityWatchE2eFixture;
  runPrimaryWorkflow: () => Promise<FullWorkflowResult>;
  readCapturedSamples: () => SampleRecord[];
  readActivitiesByDay: (day: string) => DailyActivityRecord[];
  readStoredSummary: (day: string) => DailySummaryRecord | null;
  getSummaryPath: (day: string) => string;
  readSummaryMarkdown: (day: string) => Promise<string>;
  cleanup: () => Promise<void>;
};

const MANUAL_CAPTURE_SAMPLE_ID = 'manual-capture-primary-workflow';
const MANUAL_CAPTURE_DAY = '2026-03-13';
const MANUAL_CAPTURE_FILE = 'manual-capture-primary-workflow.png';
const MANUAL_CAPTURE_BODY = 'fixture-image-primary-workflow';

export async function createFullWorkflowE2eHarness(
  options: CreateFullWorkflowE2eHarnessOptions,
): Promise<ActivityWatchFullWorkflowE2eHarness> {
  const workspaceDir = await mkdtemp(path.join(tmpdir(), 'aw-full-workflow-e2e-'));
  const fixtureFilePath = path.join(workspaceDir, 'fixture.json');
  await writeFile(fixtureFilePath, JSON.stringify(options.fixture, null, 2), 'utf8');

  const loadedFixture = await loadActivityWatchE2eFixture({
    env: {
      [ACTIVITY_WATCH_E2E_FIXTURE_ENV_VAR]: fixtureFilePath,
    },
  });

  if (!loadedFixture) {
    throw new Error('expected full workflow e2e fixture to load');
  }

  const databasePath = path.join(workspaceDir, 'data', 'activity-watch.sqlite');
  const summariesDir = path.join(workspaceDir, 'summaries');
  const db = openDatabase(databasePath);
  const samplesRepository = createSamplesRepository(db);
  const activitiesRepository = createActivitiesRepository(db);
  const dailySummariesRepository = createDailySummariesRepository(db);

  await seedActivityWatchE2eFixture({
    fixture: loadedFixture,
    appDataDir: workspaceDir,
    samplesRepository,
    activitiesRepository,
    dailySummariesRepository,
  });

  const handlers = new Map<string, IpcHandler>();
  const ipcMain = {
    handle: vi.fn((channel: string, handler: IpcHandler) => {
      handlers.set(channel, handler);
    }),
    removeHandler: vi.fn((channel: string) => {
      handlers.delete(channel);
    }),
  };
  const screenshotPath = path.join(
    workspaceDir,
    'screenshots',
    MANUAL_CAPTURE_DAY,
    MANUAL_CAPTURE_FILE,
  );
  const capturedAt = new Date(2026, 2, 13, 10, 15, 0, 0).toISOString();
  const createdAt = new Date(2026, 2, 13, 10, 15, 1, 0).toISOString();
  const manualCapture = createActivityWatchManualCaptureAction({
    pipeline: {
      run: vi.fn(async () => {
        await mkdir(path.dirname(screenshotPath), { recursive: true });
        await writeFile(screenshotPath, MANUAL_CAPTURE_BODY, 'utf8');

        return {
          status: 'captured' as const,
          id: MANUAL_CAPTURE_SAMPLE_ID,
          capturedAt,
          imagePath: screenshotPath,
          imageSha256: createHash('sha256')
            .update(MANUAL_CAPTURE_BODY)
            .digest('hex'),
          frontmostApp: 'Code',
          windowTitle: 'full-workflow.test.ts',
          captureSource: 'manual' as const,
          createdAt,
          updatedAt: createdAt,
        };
      }),
    },
    samplesRepository,
    now: () => new Date(createdAt),
  });
  const runtimeActionsIpc = createRuntimeActionsIpcParticipant({
    ipcMain,
    actions: {
      captureNow: () => manualCapture.captureNow(),
      generateSummary: vi.fn(async () => {}),
      deleteTodayData: vi.fn(async () => {}),
      openSummariesFolder: vi.fn(async () => {}),
      openDataDirectory: vi.fn(async () => {}),
      pause: vi.fn(async () => {}),
      resume: vi.fn(async () => {}),
    },
  });
  await runtimeActionsIpc.start();

  const api = createActivityWatchApi({
    invoke: async (channel, payload) => {
      const handler = handlers.get(channel);

      if (!handler) {
        throw new Error(`No IPC handler registered for channel: ${channel}`);
      }

      return handler(undefined, payload);
    },
  });
  const provider = createActivityWatchFixtureProvider(loadedFixture);
  const summaryWriter = createActivityWatchSummaryWriterService({
    activitiesRepository,
    dailySummariesRepository,
    summariesDir,
    now: () => new Date(2026, 2, 13, 21, 30, 0, 0),
  });

  return {
    api,
    loadedFixture,
    async runPrimaryWorkflow() {
      await api.actions.captureNow();

      const analysis = await processPendingAnalyses({
        samplesRepository,
        activitiesRepository,
        provider,
        createActivityId: () => 'activity-full-workflow-1',
      });
      const summary = await summaryWriter.writeDailySummary({
        day: MANUAL_CAPTURE_DAY,
      });
      const capture = samplesRepository.getById(MANUAL_CAPTURE_SAMPLE_ID);

      if (!capture) {
        throw new Error(`expected captured sample ${MANUAL_CAPTURE_SAMPLE_ID}`);
      }

      return {
        capture,
        analysis,
        summary,
      };
    },
    readCapturedSamples() {
      return samplesRepository.listCapturedWithScreenshots();
    },
    readActivitiesByDay(day) {
      return activitiesRepository.listByDay(day);
    },
    readStoredSummary(day) {
      return dailySummariesRepository.getByDay(day);
    },
    getSummaryPath(day) {
      return path.join(summariesDir, `${day}.md`);
    },
    async readSummaryMarkdown(day) {
      return readFile(path.join(summariesDir, `${day}.md`), 'utf8');
    },
    async cleanup() {
      await runtimeActionsIpc.stop?.();
      db.close();
      await rm(workspaceDir, { recursive: true, force: true });
    },
  };
}

export { ACTION_IPC_CHANNELS };
