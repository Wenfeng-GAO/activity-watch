export type AppDataPaths = {
  appDataDir: string;
  screenshotsDir: string;
  summariesDir: string;
  logsDir: string;
};

function trimTrailingSeparators(path: string): string {
  return path.replace(/[\\/]+$/, '');
}

function joinChildPath(parentPath: string, childName: string): string {
  return `${trimTrailingSeparators(parentPath)}/${childName}`;
}

export function buildAppDataPaths(appDataDir: string): AppDataPaths {
  const normalizedAppDataDir = trimTrailingSeparators(appDataDir);

  return {
    appDataDir: normalizedAppDataDir,
    screenshotsDir: joinChildPath(normalizedAppDataDir, 'screenshots'),
    summariesDir: joinChildPath(normalizedAppDataDir, 'summaries'),
    logsDir: joinChildPath(normalizedAppDataDir, 'logs'),
  };
}
