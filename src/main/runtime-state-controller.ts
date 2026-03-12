import type { ActivityWatchRuntimeState } from './runtime-state.js';

export type ActivityWatchRuntimeStateSubscriber = (
  state: ActivityWatchRuntimeState,
) => void;

export type ActivityWatchRuntimeStateController = {
  getState: () => ActivityWatchRuntimeState;
  setState: (state: ActivityWatchRuntimeState) => void;
  subscribe: (
    subscriber: ActivityWatchRuntimeStateSubscriber,
  ) => (() => void);
};

export function createActivityWatchRuntimeStateController(
  initialState: ActivityWatchRuntimeState,
): ActivityWatchRuntimeStateController {
  let state = initialState;
  const subscribers = new Set<ActivityWatchRuntimeStateSubscriber>();

  return {
    getState() {
      return state;
    },
    setState(nextState) {
      state = nextState;

      for (const subscriber of subscribers) {
        subscriber(state);
      }
    },
    subscribe(subscriber) {
      subscribers.add(subscriber);

      return () => {
        subscribers.delete(subscriber);
      };
    },
  };
}
