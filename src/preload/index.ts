export type ActivityWatchApi = Record<string, never>;

declare global {
  var activityWatch: ActivityWatchApi | undefined;
}

export function installActivityWatchApi(target: typeof globalThis = globalThis): ActivityWatchApi {
  target.activityWatch = {};
  return target.activityWatch;
}

installActivityWatchApi();
