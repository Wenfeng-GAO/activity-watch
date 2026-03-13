import { mkdtemp, rm, writeFile } from 'node:fs/promises';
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

import { createActivitiesRepository } from '../../../src/lib/storage/activities-repository.js';
import { createAppSettingsRepository } from '../../../src/lib/storage/app-settings-repository.js';
import { openDatabase } from '../../../src/lib/storage/db.js';
import { createDailySummariesRepository } from '../../../src/lib/storage/daily-summaries-repository.js';
import { createSamplesRepository } from '../../../src/lib/storage/samples-repository.js';
import {
  ACTIVITY_WATCH_E2E_FIXTURE_ENV_VAR,
  createActivityWatchOnboardingCompletionAction,
  createActivityWatchRuntimeStateController,
  createActivityWatchSettingsService,
  createOnboardingIpcParticipant,
  loadActivityWatchE2eFixture,
  seedActivityWatchE2eFixture,
  type ActivityWatchE2eFixture,
  type ActivityWatchRuntimeStateController,
  type ActivityWatchSettingsService,
} from '../../../src/main/index.js';
import { createActivityWatchApi, type ActivityWatchApi } from '../../../src/preload/index.js';
import type { ActivityWatchPermissionSnapshot } from '../../../src/shared/onboarding.js';

type IpcHandler = (event: unknown, payload?: unknown) => unknown | Promise<unknown>;

type CreateOnboardingE2eHarnessOptions = {
  fixture: ActivityWatchE2eFixture;
  permissionSnapshot: ActivityWatchPermissionSnapshot;
};

export type ActivityWatchOnboardingE2eHarness = {
  api: ActivityWatchApi;
  loadedFixture: ActivityWatchE2eFixture;
  databasePath: string;
  onboardingWindow: {
    close: ReturnType<typeof vi.fn>;
  };
  runtimeState: ActivityWatchRuntimeStateController;
  settingsService: ActivityWatchSettingsService;
  setPermissionSnapshot: (snapshot: ActivityWatchPermissionSnapshot) => void;
  getStoredModelApiKey: () => string | null;
  cleanup: () => Promise<void>;
};

export async function createOnboardingE2eHarness(
  options: CreateOnboardingE2eHarnessOptions,
): Promise<ActivityWatchOnboardingE2eHarness> {
  const workspaceDir = await mkdtemp(path.join(tmpdir(), 'aw-onboarding-e2e-'));
  const fixtureFilePath = path.join(workspaceDir, 'fixture.json');
  await writeFile(fixtureFilePath, JSON.stringify(options.fixture, null, 2), 'utf8');

  const loadedFixture = await loadActivityWatchE2eFixture({
    env: {
      [ACTIVITY_WATCH_E2E_FIXTURE_ENV_VAR]: fixtureFilePath,
    },
  });

  if (!loadedFixture) {
    throw new Error('expected onboarding e2e fixture to load');
  }

  const databasePath = path.join(workspaceDir, 'data', 'activity-watch.sqlite');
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
  let storedModelApiKey: string | null = null;
  let permissionSnapshot = options.permissionSnapshot;

  const runtimeState = createActivityWatchRuntimeStateController({
    kind: 'onboarding',
  });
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
  const onboardingWindow = {
    close: vi.fn(),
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
  const onboardingIpc = createOnboardingIpcParticipant({
    ipcMain,
    permissionChecker: {
      check: vi.fn(async () => permissionSnapshot),
    },
    notificationPermissionRequester: {
      request: vi.fn(async () => permissionSnapshot.notifications),
    },
    completionAction: createActivityWatchOnboardingCompletionAction({
      settingsService,
      permissionChecker: {
        check: vi.fn(async () => permissionSnapshot),
      },
      runtimeState,
      onboardingWindowController: {
        getWindow: vi.fn(() => onboardingWindow),
      },
    }),
  });
  await onboardingIpc.start();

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
    onboardingWindow,
    runtimeState,
    settingsService,
    setPermissionSnapshot(snapshot) {
      permissionSnapshot = snapshot;
    },
    getStoredModelApiKey() {
      return storedModelApiKey;
    },
    async cleanup() {
      await onboardingIpc.stop?.();
      db.close();
      await rm(workspaceDir, { recursive: true, force: true });
    },
  };
}
