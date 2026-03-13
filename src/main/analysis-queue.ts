import { randomUUID } from 'node:crypto';

import type { ScreenshotAnalysisProvider } from '../lib/analysis/provider.js';
import { type ActivitiesRepository } from '../lib/storage/activities-repository.js';
import { type SamplesRepository } from '../lib/storage/samples-repository.js';
import { persistAnalyzedActivity } from './activity-persistence.js';
import { syncAnalysisRuntimeState } from './analysis-runtime-state.js';
import {
  executeSampleAnalysis,
  type BuildScreenshotAnalysisProviderInput,
} from './analysis-executor.js';
import type { ActivityWatchRuntimeStateController } from './runtime-state-controller.js';

export type { BuildScreenshotAnalysisProviderInput } from './analysis-executor.js';

export interface AnalysisQueueDependencies {
  samplesRepository: SamplesRepository;
  activitiesRepository: ActivitiesRepository;
  provider: ScreenshotAnalysisProvider;
  createActivityId?: () => string;
  buildProviderInput?: BuildScreenshotAnalysisProviderInput;
  runtimeState?: Pick<ActivityWatchRuntimeStateController, 'getState' | 'setState'>;
  now?: () => Date;
}

export type ActivityWatchAnalysisQueueHandle = {
  stop: () => void | Promise<void>;
};

export type ActivityWatchAnalysisQueueIntervalStarter = (
  callback: () => void | Promise<void>,
  intervalMs: number,
) =>
  | ActivityWatchAnalysisQueueHandle
  | Promise<ActivityWatchAnalysisQueueHandle>;

export interface AnalysisQueueLoopDependencies extends AnalysisQueueDependencies {
  pollIntervalMs: number;
  startInterval?: ActivityWatchAnalysisQueueIntervalStarter;
  onError?: (error: unknown) => void | Promise<void>;
}

export interface ActivityWatchAnalysisQueueLoop {
  start: () => Promise<void>;
  stop: () => Promise<void>;
}

export interface ProcessPendingAnalysesResult {
  processedSampleIds: string[];
}

export async function processPendingAnalyses(
  dependencies: AnalysisQueueDependencies,
): Promise<ProcessPendingAnalysesResult> {
  const createActivityId = dependencies.createActivityId ?? randomUUID;
  const processedSampleIds: string[] = [];
  const now = dependencies.now?.() ?? new Date();

  for (const sample of dependencies.samplesRepository.listPendingAnalysisWork(now)) {
    const execution = await executeSampleAnalysis(
      {
        samplesRepository: dependencies.samplesRepository,
        provider: dependencies.provider,
        buildProviderInput: dependencies.buildProviderInput,
        now: () => now,
      },
      sample,
    );

    if (execution.status === 'success') {
      persistAnalyzedActivity(
        {
          activitiesRepository: dependencies.activitiesRepository,
          createActivityId,
        },
        execution,
      );
      processedSampleIds.push(sample.id);
    }
  }

  if (dependencies.runtimeState) {
    syncAnalysisRuntimeState({
      samplesRepository: dependencies.samplesRepository,
      runtimeState: dependencies.runtimeState,
      now: () => now,
    });
  }

  return { processedSampleIds };
}

export function createAnalysisQueueLoop(
  dependencies: AnalysisQueueLoopDependencies,
): ActivityWatchAnalysisQueueLoop {
  const startInterval = dependencies.startInterval ?? startAnalysisQueueInterval;
  let activeHandle: ActivityWatchAnalysisQueueHandle | undefined;
  let inFlightRun: Promise<void> | undefined;

  const runTick = async () => {
    if (inFlightRun) {
      return inFlightRun;
    }

    inFlightRun = (async () => {
      try {
        await processPendingAnalyses(dependencies);
      } catch (error) {
        await dependencies.onError?.(error);
      } finally {
        inFlightRun = undefined;
      }
    })();

    return inFlightRun;
  };

  return {
    async start() {
      if (activeHandle) {
        return;
      }

      activeHandle = await startInterval(runTick, dependencies.pollIntervalMs);
    },
    async stop() {
      if (!activeHandle) {
        return;
      }

      const handle = activeHandle;
      activeHandle = undefined;
      await handle.stop();
    },
  };
}

function startAnalysisQueueInterval(
  callback: () => void | Promise<void>,
  intervalMs: number,
): ActivityWatchAnalysisQueueHandle {
  const interval = setInterval(() => {
    void callback();
  }, intervalMs);

  return {
    stop: () => {
      clearInterval(interval);
    },
  };
}
