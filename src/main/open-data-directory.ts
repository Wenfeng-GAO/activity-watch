export type OpenDataDirectoryResult = {
  appDataDir: string;
};

export type OpenDataDirectoryPathOpener = (
  targetPath: string,
) => string | Promise<string>;

export interface ActivityWatchOpenDataDirectoryAction {
  openDataDirectory(): Promise<OpenDataDirectoryResult>;
}

export interface ActivityWatchOpenDataDirectoryActionDependencies {
  appDataDir: string;
  openPath: OpenDataDirectoryPathOpener;
}

export function createOpenDataDirectoryAction(
  dependencies: ActivityWatchOpenDataDirectoryActionDependencies,
): ActivityWatchOpenDataDirectoryAction {
  return {
    async openDataDirectory() {
      const openResult = await dependencies.openPath(dependencies.appDataDir);

      if (openResult !== '') {
        throw new Error(`Failed to open app data directory: ${openResult}`);
      }

      return {
        appDataDir: dependencies.appDataDir,
      };
    },
  };
}
