export type OpenSummariesFolderResult = {
  summariesDir: string;
};

export type OpenSummariesFolderPathOpener = (
  targetPath: string,
) => string | Promise<string>;

export interface ActivityWatchOpenSummariesFolderAction {
  openSummariesFolder(): Promise<OpenSummariesFolderResult>;
}

export interface ActivityWatchOpenSummariesFolderActionDependencies {
  summariesDir: string;
  openPath: OpenSummariesFolderPathOpener;
}

export function createOpenSummariesFolderAction(
  dependencies: ActivityWatchOpenSummariesFolderActionDependencies,
): ActivityWatchOpenSummariesFolderAction {
  return {
    async openSummariesFolder() {
      const openResult = await dependencies.openPath(dependencies.summariesDir);

      if (openResult !== '') {
        throw new Error(`Failed to open summaries folder: ${openResult}`);
      }

      return {
        summariesDir: dependencies.summariesDir,
      };
    },
  };
}
