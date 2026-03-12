import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

export type FileLogger = {
  logFilePath: string;
  log(message: string): Promise<void>;
};

export type FileLoggerOptions = {
  logsDir: string;
  filename?: string;
  now?: () => Date;
};

export function createFileLogger(options: FileLoggerOptions): FileLogger {
  const logFilePath = path.join(
    options.logsDir,
    options.filename ?? 'activity-watch.log',
  );
  const now = options.now ?? (() => new Date());

  return {
    logFilePath,
    async log(message: string) {
      await mkdir(options.logsDir, { recursive: true });
      await appendFile(logFilePath, formatLogEntry(now(), message), 'utf8');
    },
  };
}

function formatLogEntry(timestamp: Date, message: string): string {
  return `[${timestamp.toISOString()}] ${message}\n`;
}
