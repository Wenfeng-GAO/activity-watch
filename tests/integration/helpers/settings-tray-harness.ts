import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { MenuItemConstructorOptions } from 'electron';
import { vi } from 'vitest';

vi.mock('electron', () => ({
  contextBridge: {
    exposeInMainWorld: vi.fn(),
  },
  ipcRenderer: {
    invoke: vi.fn(),
  },
}));

import type { AppSettings } from '../../../src/lib/domain/config.js';
import { createActivitiesRepository } from '../../../src/lib/storage/activities-repository.js';
import { createAppSettingsRepository } from '../../../src/lib/storage/app-settings-repository.js';
import { openDatabase } from '../../../src/lib/storage/db.js';
import { createDailySummariesRepository } from '../../../src/lib/storage/daily-summaries-repository.js';
import { createSamplesRepository } from '../../../src/lib/storage/samples-repository.js';
import {
  ACTIVITY_WATCH_E2E_FIXTURE_ENV_VAR,
  createActivityWatchManualCaptureAction,
  createActivityWatchManualSummaryAction,
  createActivityWatchRuntimeStateController,
  createActivityWatchSettingsService,
  createActivityWatchSummaryWriterService,
  createRuntimeActionsIpcParticipant,
  createRuntimeStateTrayRefreshParticipant,
  createSettingsIpcParticipant,
  createTrayRefreshHelper,
  formatActivityWatchTrayStateLabel,
  loadActivityWatchE2eFixture,
  seedActivityWatchE2eFixture,
  type ActivityWatchE2eFixture,
  type ActivityWatchRuntimeStateController,
} from '../../../src/main/index.js';
import {
  createActivityWatchApi,
  type ActivityWatchApi,
} from '../../../src/preload/index.js';
import type { ActivityWatchModelConnectionTestResult } from '../../../src/shared/settings.js';
import type { ActivityWatchRuntimeState } from '../../../src/main/index.js';

type IpcHandler = (event: unknown, payload?: unknown) => unknown | Promise<unknown>;

type CreateSettingsTrayE2eHarnessOptions = {
  fixture: ActivityWatchE2eFixture;
  initialRuntimeState?: ActivityWatchRuntimeState;
};

export type ActivityWatchSettingsTrayE2eHarness = {
  api: ActivityWatchApi;
  loadedFixture: ActivityWatchE2eFixture;
  databasePath: string;
  runtimeState: ActivityWatchRuntimeStateController;
  settingsService: ReturnType<typeof createActivityWatchSettingsService>;
  readStoredSettings: () => AppSettings;
  getStoredModelApiKey: () => string | null;
  readTrayLabels: () => string[];
  clickTrayAction: (
    id: 'action.captureNow' | 'action.generateSummary',
  ) => Promise<void>;
  readSummaryMarkdown: (day: string) => Promise<string>;
  hasSummaryFile: (day: string) => boolean;
  cleanup: () => Promise<void>;
};

export async function createSettingsTrayE2eHarness(
  options: CreateSettingsTrayE2eHarnessOptions,
): Promise<ActivityWatchSettingsTrayE2eHarness> {
  const workspaceDir = await mkdtemp(path.join(tmpdir(), 'aw-settings-tray-e2e-'));
  const fixtureFilePath = path.join(workspaceDir, 'fixture.json');
  await writeFile(fixtureFilePath, JSON.stringify(options.fixture, null, 2), 'utf8');

  const loadedFixture = await loadActivityWatchE2eFixture({
    env: {
      [ACTIVITY_WATCH_E2E_FIXTURE_ENV_VAR]: fixtureFilePath,
    },
  });

  if (!loadedFixture) {
    throw new Error('expected settings/tray e2e fixture to load');
  }

  const databasePath = path.join(workspaceDir, 'data', 'activity-watch.sqlite');
  const summariesDir = path.join(workspaceDir, 'summaries');
  const db = openDatabase(databasePath);
  const settingsRepository = createAppSettingsRepository(db);
  const samplesRepository = createSamplesRepository(db);
  const activitiesRepository = createActivitiesRepository(db);
  const dailySummariesRepository = createDailySummariesRepository(db);

  await seedActivityWatchE2eFixture({
    fixture: loadedFixture,
    appDataDir: workspaceDir,
    settingsRepository,
    samplesRepository,
    activitiesRepository,
    dailySummariesRepository,
  });

  let launchAtLogin = loadedFixture.settings?.launchAtLogin ?? false;
  let storedModelApiKey =
    loadedFixture.settings && loadedFixture.settings.modelBaseUrl
      ? 'sk-fixture-existing'
      : null;

  const runtimeState = createActivityWatchRuntimeStateController(
    options.initialRuntimeState ?? {
      kind: 'degraded',
      reason: 'summary-failures',
    },
  );
  const settingsService = createActivityWatchSettingsService({
    settingsRepository,
    modelApiKeyReader: {
      read: vi.fn(async () =>
        storedModelApiKey
          ? { status: 'found' as const, apiKey: storedModelApiKey }
          : { status: 'not-found' as const },
      ),
    },
    modelApiKeyWriter: {
      write: vi.fn(async (apiKey: string) => {
        storedModelApiKey = apiKey;
        return { status: 'saved' as const };
      }),
    },
    modelApiKeyDeleter: {
      delete: vi.fn(async () => {
        storedModelApiKey = null;
        return { status: 'deleted' as const };
      }),
    },
    electronApp: {
      getLoginItemSettings: vi.fn(() => ({
        openAtLogin: launchAtLogin,
      })),
      setLoginItemSettings: vi.fn(({ openAtLogin }: { openAtLogin: boolean }) => {
        launchAtLogin = openAtLogin;
      }),
    },
  });
  const modelConnectionTestResult: ActivityWatchModelConnectionTestResult = {
    status: 'connected',
    message: 'Connected to the provider.',
  };
  const handlers = new Map<string, IpcHandler>();
  const ipcMain = {
    handle: vi.fn((channel: string, handler: IpcHandler) => {
      handlers.set(channel, handler);
    }),
    removeHandler: vi.fn((channel: string) => {
      handlers.delete(channel);
    }),
  };
  const settingsIpc = createSettingsIpcParticipant({
    ipcMain,
    settingsService,
    modelConnectionTestService: {
      testConnection: vi.fn(async () => modelConnectionTestResult),
    },
  });

  let latestTrayMenu: MenuItemConstructorOptions[] = [];
  const tray = {
    setContextMenu: vi.fn((menu: unknown) => {
      latestTrayMenu = menu as MenuItemConstructorOptions[];
    }),
  };
  const refreshTray = createTrayRefreshHelper({
    nativeTray: {
      getTray: () => tray,
    },
    formatStateLabel: formatActivityWatchTrayStateLabel,
    buildContextMenu: (template) => template,
  });

  const manualCapture = createActivityWatchManualCaptureAction({
    pipeline: {
      run: vi.fn(async () => ({
        status: 'captured' as const,
        id: 'manual-capture-e2e-1',
        capturedAt: '2026-03-13T02:30:00.000Z',
        imagePath: path.join(
          workspaceDir,
          'screenshots',
          '2026-03-13',
          'manual-capture-e2e-1.png',
        ),
        imageSha256: 'manual-capture-e2e-sha',
        frontmostApp: 'Code',
        windowTitle: 'settings-tray-e2e',
        captureSource: 'manual' as const,
        createdAt: '2026-03-13T02:30:01.000Z',
        updatedAt: '2026-03-13T02:30:01.000Z',
      })),
    },
    samplesRepository,
    refreshVisibleState: () => trayRuntimeState.refreshCurrentState(),
    now: () => new Date('2026-03-13T02:30:00.000Z'),
  });
  const manualSummary = createActivityWatchManualSummaryAction({
    summaryWriter: createActivityWatchSummaryWriterService({
      activitiesRepository,
      dailySummariesRepository,
      summariesDir,
      now: () => new Date('2026-03-13T13:30:00.000Z'),
    }),
    runtimeState,
    now: () => new Date(2026, 2, 13, 21, 30, 0, 0),
  });
  const runtimeActionsIpc = createRuntimeActionsIpcParticipant({
    ipcMain,
    actions: {
      captureNow: () => manualCapture.captureNow(),
      generateSummary: () => manualSummary.generateSummaryNow(),
      deleteTodayData: vi.fn(async () => {}),
      openSummariesFolder: vi.fn(async () => {}),
      openDataDirectory: vi.fn(async () => {}),
      pause: vi.fn(async () => {}),
      resume: vi.fn(async () => {}),
    },
  });
  const trayRuntimeState = createRuntimeStateTrayRefreshParticipant({
    runtimeState,
    refreshTray,
    getSnapshot: () => ({
      nextCaptureLabel: 'Next capture at 10:05',
      todaySampleCount: samplesRepository.listByCapturedAtRange(
        '2026-03-13T00:00:00.000Z',
        '2026-03-14T00:00:00.000Z',
      ).length,
      todayAnalyzedCount: activitiesRepository.listByDay('2026-03-13').length,
      handlers: {
        captureNow: () => manualCapture.captureNow(),
        generateSummary: () => manualSummary.generateSummaryNow(),
      },
    }),
  });

  await settingsIpc.start();
  await runtimeActionsIpc.start();
  await trayRuntimeState.start();

  const api = createActivityWatchApi({
    invoke: async (channel, payload) => {
      const handler = handlers.get(channel);

      if (!handler) {
        throw new Error(`No IPC handler registered for channel: ${channel}`);
      }

      return handler(undefined, payload);
    },
  });

  return {
    api,
    loadedFixture,
    databasePath,
    runtimeState,
    settingsService,
    readStoredSettings() {
      return settingsRepository.get();
    },
    getStoredModelApiKey() {
      return storedModelApiKey;
    },
    readTrayLabels() {
      return latestTrayMenu
        .map((item) => item.label)
        .filter((label): label is string => typeof label === 'string');
    },
    async clickTrayAction(id) {
      const item = latestTrayMenu.find((entry) => entry.id === id);

      if (!item || typeof item.click !== 'function') {
        throw new Error(`expected tray action ${id}`);
      }

      await item.click(undefined, undefined, undefined);
    },
    async readSummaryMarkdown(day) {
      return readFile(path.join(summariesDir, `${day}.md`), 'utf8');
    },
    hasSummaryFile(day) {
      return existsSync(path.join(summariesDir, `${day}.md`));
    },
    async cleanup() {
      await trayRuntimeState.stop?.();
      await runtimeActionsIpc.stop?.();
      await settingsIpc.stop?.();
      db.close();
      await rm(workspaceDir, { recursive: true, force: true });
    },
  };
}
