import { describe, expect, it } from 'vitest';

import {
  ACTIVITY_WATCH_MODEL_CONFIG_KEYS,
  ACTIVITY_WATCH_RUNTIME_DEGRADED_REASONS,
  ACTIVITY_WATCH_RUNTIME_PERMISSIONS,
  ACTIVITY_WATCH_RUNTIME_STATE_KINDS,
  createActivityWatchRuntimeStateController,
  type ActivityWatchRuntimeState,
} from '../../../src/main/index';

describe('runtime state model', () => {
  it('defines the approved runtime states as a shared discriminated union', () => {
    const states = [
      { kind: 'onboarding' },
      {
        kind: 'needs_permission',
        missingPermissions: ['screen-recording'],
      },
      {
        kind: 'needs_model_config',
        missingKeys: ['model_provider', 'model_api_key'],
      },
      { kind: 'running' },
      {
        kind: 'paused',
        resumeAt: new Date('2026-03-12T09:30:00.000Z'),
      },
      {
        kind: 'degraded',
        reason: 'analysis-backlog',
      },
    ] satisfies ActivityWatchRuntimeState[];

    expect(ACTIVITY_WATCH_RUNTIME_STATE_KINDS).toEqual([
      'onboarding',
      'needs_permission',
      'needs_model_config',
      'running',
      'paused',
      'degraded',
    ]);
    expect(states.map((state) => state.kind)).toEqual(
      ACTIVITY_WATCH_RUNTIME_STATE_KINDS,
    );
    expect(states[1]).toMatchObject({
      kind: 'needs_permission',
      missingPermissions: ['screen-recording'],
    });
    expect(states[2]).toMatchObject({
      kind: 'needs_model_config',
      missingKeys: ['model_provider', 'model_api_key'],
    });
    expect(states[4]).toMatchObject({
      kind: 'paused',
      resumeAt: new Date('2026-03-12T09:30:00.000Z'),
    });
    expect(states[5]).toMatchObject({
      kind: 'degraded',
      reason: 'analysis-backlog',
    });
  });

  it('shares the typed metadata for permissions, model config keys, and degraded reasons', () => {
    expect(ACTIVITY_WATCH_RUNTIME_PERMISSIONS).toEqual([
      'screen-recording',
      'accessibility',
      'notifications',
    ]);
    expect(ACTIVITY_WATCH_MODEL_CONFIG_KEYS).toEqual([
      'model_provider',
      'model_base_url',
      'vision_model',
      'summary_model',
      'model_api_key',
    ]);
    expect(ACTIVITY_WATCH_RUNTIME_DEGRADED_REASONS).toEqual([
      'analysis-backlog',
      'analysis-failures',
      'capture-failures',
      'summary-failures',
    ]);
  });

  it('provides a controller with read, write, and subscription semantics', () => {
    const controller = createActivityWatchRuntimeStateController({
      kind: 'onboarding',
    });
    const observedStates: ActivityWatchRuntimeState[] = [];

    const unsubscribe = controller.subscribe((state) => {
      observedStates.push(state);
    });

    expect(controller.getState()).toEqual({ kind: 'onboarding' });

    const nextState: ActivityWatchRuntimeState = {
      kind: 'needs_permission',
      missingPermissions: ['screen-recording'],
    };

    controller.setState(nextState);

    expect(controller.getState()).toBe(nextState);
    expect(observedStates).toEqual([nextState]);

    unsubscribe();
    controller.setState({ kind: 'running' });

    expect(observedStates).toEqual([nextState]);
  });
});
