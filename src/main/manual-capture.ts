import type { SamplesRepository } from '../lib/storage/samples-repository.js';
import {
  persistCaptureResult,
  runManualCapturePipeline,
  type ActivityWatchCapturePipeline,
  type ActivityWatchCapturePipelineResult,
} from './capture.js';

export interface ActivityWatchManualCaptureAction {
  captureNow(): Promise<ActivityWatchCapturePipelineResult>;
}

export interface ActivityWatchManualCaptureActionDependencies {
  pipeline: Pick<ActivityWatchCapturePipeline, 'run'>;
  samplesRepository: SamplesRepository;
  refreshVisibleState?: () => void | Promise<void>;
  now?: () => Date;
}

export function createActivityWatchManualCaptureAction(
  dependencies: ActivityWatchManualCaptureActionDependencies,
): ActivityWatchManualCaptureAction {
  return {
    async captureNow() {
      const result = await runManualCapturePipeline({
        pipeline: dependencies.pipeline,
        now: dependencies.now,
      });

      persistCaptureResult(dependencies.samplesRepository, result);
      await dependencies.refreshVisibleState?.();

      return result;
    },
  };
}
