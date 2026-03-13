import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type {
  CreateActivityInput,
  ActivitiesRepository,
} from '../lib/storage/activities-repository.js';
import type { AppSettingsRepository } from '../lib/storage/app-settings-repository.js';
import type {
  CreateDailySummaryInput,
  DailySummariesRepository,
} from '../lib/storage/daily-summaries-repository.js';
import type { AppSettings } from '../lib/domain/config.js';
import type {
  SampleAnalysisStatus,
  SamplesRepository,
  UpdateSampleInput,
} from '../lib/storage/samples-repository.js';
import type {
  ScreenshotAnalysisProvider,
  ScreenshotAnalysisProviderResult,
} from '../lib/analysis/provider.js';

export const ACTIVITY_WATCH_E2E_FIXTURE_ENV_VAR =
  'ACTIVITY_WATCH_E2E_FIXTURE';

export type ActivityWatchE2eFixture = {
  settings?: AppSettings;
  modelApiKey?: string | null;
  provider?: {
    responses?: ActivityWatchE2eFixtureProviderResponse[];
  };
  seed?: {
    samples?: ActivityWatchE2eFixtureSample[];
    activities?: CreateActivityInput[];
    summaries?: ActivityWatchE2eFixtureSummary[];
  };
};

export type ActivityWatchE2eFixtureProviderResponse = {
  screenshotPath: string;
  provider?: string;
  model?: string;
  rawText: string;
};

type ActivityWatchFixtureSampleBase = {
  id: string;
  capturedAt: string;
  captureSource: string;
  frontmostApp?: string | null;
  windowTitle?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type ActivityWatchE2eFixtureCapturedSample =
  ActivityWatchFixtureSampleBase & {
    status: 'captured';
    imagePath: string;
    imageSha256?: string;
    screenshotBody?: string;
    analysisStatus?: SampleAnalysisStatus;
    analysisAttempts?: number;
    analysisLastFailedAt?: string | null;
    analysisNextRetryAt?: string | null;
    errorMessage?: string | null;
  };

export type ActivityWatchE2eFixtureSkippedSample =
  ActivityWatchFixtureSampleBase & {
    status: 'skipped';
    skipReason: string;
  };

export type ActivityWatchE2eFixtureSample =
  | ActivityWatchE2eFixtureCapturedSample
  | ActivityWatchE2eFixtureSkippedSample;

export type ActivityWatchE2eFixtureSummary = Omit<
  CreateDailySummaryInput,
  'markdownPath'
> & {
  markdownPath?: string | null;
  markdown?: string;
};

type LoadActivityWatchE2eFixtureOptions = {
  env?: NodeJS.ProcessEnv;
  readFixtureFile?: (filePath: string) => Promise<string>;
};

export type SeedActivityWatchE2eFixtureDependencies = {
  fixture: ActivityWatchE2eFixture;
  appDataDir: string;
  settingsRepository?: Pick<AppSettingsRepository, 'set'>;
  samplesRepository: Pick<
    SamplesRepository,
    'insertCapturedSample' | 'insertSkippedSample' | 'update'
  >;
  activitiesRepository: Pick<ActivitiesRepository, 'create'>;
  dailySummariesRepository?: Pick<DailySummariesRepository, 'create'>;
};

export async function loadActivityWatchE2eFixture(
  options: LoadActivityWatchE2eFixtureOptions = {},
): Promise<ActivityWatchE2eFixture | null> {
  const env = options.env ?? process.env;
  const fixtureFilePath = env[ACTIVITY_WATCH_E2E_FIXTURE_ENV_VAR]?.trim();

  if (!fixtureFilePath) {
    return null;
  }

  const readFixtureFile = options.readFixtureFile ?? readFixtureFileText;
  const fixture = JSON.parse(
    await readFixtureFile(fixtureFilePath),
  ) as unknown;

  if (fixture === null || Array.isArray(fixture) || typeof fixture !== 'object') {
    throw new Error(
      `Fixture file must contain a JSON object: ${fixtureFilePath}`,
    );
  }

  return fixture as ActivityWatchE2eFixture;
}

export function createActivityWatchFixtureProvider(
  fixture: ActivityWatchE2eFixture,
): ScreenshotAnalysisProvider {
  const responses = fixture.provider?.responses ?? [];

  return {
    async analyzeScreenshot(input) {
      const matchedResponse = responses.find((response) =>
        matchesFixtureScreenshotPath(input.screenshot.path, response.screenshotPath),
      );

      if (!matchedResponse) {
        throw new Error(
          `No e2e fixture response configured for screenshot: ${input.screenshot.path}`,
        );
      }

      return createFixtureProviderResult(matchedResponse);
    },
  };
}

export async function seedActivityWatchE2eFixture(
  dependencies: SeedActivityWatchE2eFixtureDependencies,
): Promise<void> {
  if (dependencies.fixture.settings) {
    dependencies.settingsRepository?.set(dependencies.fixture.settings);
  }

  for (const sample of dependencies.fixture.seed?.samples ?? []) {
    if (sample.status === 'captured') {
      await insertCapturedFixtureSample(dependencies, sample);
      continue;
    }

    insertSkippedFixtureSample(dependencies, sample);
  }

  for (const activity of dependencies.fixture.seed?.activities ?? []) {
    dependencies.activitiesRepository.create(activity);
  }

  for (const summary of dependencies.fixture.seed?.summaries ?? []) {
    await insertFixtureSummary(dependencies, summary);
  }
}

async function readFixtureFileText(filePath: string): Promise<string> {
  return readFile(filePath, 'utf8');
}

function createFixtureProviderResult(
  response: ActivityWatchE2eFixtureProviderResponse,
): ScreenshotAnalysisProviderResult {
  return {
    provider: response.provider ?? 'activity-watch-e2e-fixture',
    model: response.model ?? 'fixture-vision-model',
    rawText: response.rawText,
  };
}

function matchesFixtureScreenshotPath(
  actualPath: string,
  fixturePath: string,
): boolean {
  const normalizedActualPath = normalizePath(actualPath);
  const normalizedFixturePath = normalizePath(fixturePath);

  if (path.isAbsolute(fixturePath)) {
    return normalizedActualPath === normalizedFixturePath;
  }

  return (
    normalizedActualPath === normalizedFixturePath ||
    normalizedActualPath.endsWith(`/${trimLeadingSeparators(normalizedFixturePath)}`)
  );
}

async function insertCapturedFixtureSample(
  dependencies: SeedActivityWatchE2eFixtureDependencies,
  sample: ActivityWatchE2eFixtureCapturedSample,
): Promise<void> {
  const imagePath = resolveFixturePath(dependencies.appDataDir, sample.imagePath);

  if (sample.screenshotBody !== undefined) {
    await writeFixtureFile(imagePath, sample.screenshotBody);
  }

  dependencies.samplesRepository.insertCapturedSample({
    id: sample.id,
    capturedAt: sample.capturedAt,
    imagePath,
    imageSha256: resolveFixtureImageSha256(sample),
    frontmostApp: sample.frontmostApp ?? null,
    windowTitle: sample.windowTitle ?? null,
    captureSource: sample.captureSource,
    createdAt: sample.createdAt ?? sample.capturedAt,
    updatedAt: sample.updatedAt ?? sample.createdAt ?? sample.capturedAt,
  });

  const updateInput = buildCapturedSampleUpdate(sample);

  if (updateInput) {
    dependencies.samplesRepository.update(sample.id, updateInput);
  }
}

function insertSkippedFixtureSample(
  dependencies: SeedActivityWatchE2eFixtureDependencies,
  sample: ActivityWatchE2eFixtureSkippedSample,
): void {
  dependencies.samplesRepository.insertSkippedSample({
    id: sample.id,
    capturedAt: sample.capturedAt,
    frontmostApp: sample.frontmostApp ?? null,
    windowTitle: sample.windowTitle ?? null,
    captureSource: sample.captureSource,
    skipReason: sample.skipReason,
    createdAt: sample.createdAt ?? sample.capturedAt,
    updatedAt: sample.updatedAt ?? sample.createdAt ?? sample.capturedAt,
  });
}

function buildCapturedSampleUpdate(
  sample: ActivityWatchE2eFixtureCapturedSample,
): UpdateSampleInput | null {
  const updateInput: UpdateSampleInput = {};

  assignOptionalUpdate(updateInput, 'analysisStatus', sample.analysisStatus);
  assignOptionalUpdate(updateInput, 'analysisAttempts', sample.analysisAttempts);
  assignOptionalUpdate(
    updateInput,
    'analysisLastFailedAt',
    sample.analysisLastFailedAt,
  );
  assignOptionalUpdate(
    updateInput,
    'analysisNextRetryAt',
    sample.analysisNextRetryAt,
  );
  assignOptionalUpdate(updateInput, 'errorMessage', sample.errorMessage);
  assignOptionalUpdate(
    updateInput,
    'updatedAt',
    sample.updatedAt ?? sample.createdAt ?? sample.capturedAt,
  );

  return Object.keys(updateInput).length > 0 ? updateInput : null;
}

async function insertFixtureSummary(
  dependencies: SeedActivityWatchE2eFixtureDependencies,
  summary: ActivityWatchE2eFixtureSummary,
): Promise<void> {
  if (!dependencies.dailySummariesRepository) {
    return;
  }

  let markdownPath: string | null = null;

  if (summary.markdownPath) {
    markdownPath = resolveFixturePath(dependencies.appDataDir, summary.markdownPath);
  } else if (summary.markdown !== undefined) {
    markdownPath = resolveFixturePath(
      dependencies.appDataDir,
      `summaries/${summary.day}.md`,
    );
  }

  if (markdownPath && summary.markdown !== undefined) {
    await writeFixtureFile(markdownPath, summary.markdown);
  }

  dependencies.dailySummariesRepository.create({
    id: summary.id,
    day: summary.day,
    markdownPath,
    status: summary.status,
    generatedAt: summary.generatedAt ?? null,
    inputSampleCount: summary.inputSampleCount ?? 0,
    rawModel: summary.rawModel ?? null,
  });
}

function resolveFixtureImageSha256(
  sample: ActivityWatchE2eFixtureCapturedSample,
): string {
  if (sample.imageSha256) {
    return sample.imageSha256;
  }

  if (sample.screenshotBody !== undefined) {
    return createHash('sha256').update(sample.screenshotBody).digest('hex');
  }

  throw new Error(
    `Captured fixture sample requires imageSha256 or screenshotBody: ${sample.id}`,
  );
}

async function writeFixtureFile(
  filePath: string,
  content: string,
): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, content, 'utf8');
}

function resolveFixturePath(appDataDir: string, fixturePath: string): string {
  if (path.isAbsolute(fixturePath)) {
    return fixturePath;
  }

  return path.join(appDataDir, fixturePath);
}

function normalizePath(value: string): string {
  return value.replaceAll('\\', '/');
}

function trimLeadingSeparators(value: string): string {
  return value.replace(/^\/+/, '');
}

function assignOptionalUpdate<Key extends keyof UpdateSampleInput>(
  target: UpdateSampleInput,
  key: Key,
  value: UpdateSampleInput[Key] | undefined,
): void {
  if (value !== undefined) {
    target[key] = value;
  }
}
