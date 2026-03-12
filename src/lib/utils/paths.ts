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

function formatCaptureDay(capturedAt: Date): string {
  return capturedAt.toISOString().slice(0, 10);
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

export function buildScreenshotDayDir(
  screenshotsDir: string,
  capturedAt: Date,
): string {
  return joinChildPath(screenshotsDir, formatCaptureDay(capturedAt));
}

export function buildScreenshotFileName(capturedAt: Date): string {
  return `${capturedAt.toISOString().replaceAll(':', '-')}.png`;
}

export function buildScreenshotFilePath(
  screenshotsDir: string,
  capturedAt: Date,
): string {
  return joinChildPath(
    buildScreenshotDayDir(screenshotsDir, capturedAt),
    buildScreenshotFileName(capturedAt),
  );
}
