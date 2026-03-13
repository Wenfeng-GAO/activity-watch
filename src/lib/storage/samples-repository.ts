import type { AppDatabase } from './db.js';

export type SampleStatus = 'captured' | 'skipped' | 'deleted';
export type SampleAnalysisStatus = 'pending' | 'success' | 'failed';

export type SampleRecord = {
  id: string;
  capturedAt: string;
  imagePath: string | null;
  imageSha256: string | null;
  frontmostApp: string | null;
  windowTitle: string | null;
  captureSource: string;
  status: SampleStatus;
  skipReason: string | null;
  analysisStatus: SampleAnalysisStatus;
  analysisAttempts: number;
  analysisLastFailedAt: string | null;
  analysisNextRetryAt: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CreateCapturedSampleInput = {
  id: string;
  capturedAt: string;
  imagePath: string;
  imageSha256: string;
  frontmostApp?: string | null;
  windowTitle?: string | null;
  captureSource: string;
  createdAt?: string;
  updatedAt?: string;
};

export type CreateSkippedSampleInput = {
  id: string;
  capturedAt: string;
  frontmostApp?: string | null;
  windowTitle?: string | null;
  captureSource: string;
  skipReason: string;
  createdAt?: string;
  updatedAt?: string;
};

export type UpdateSampleInput = Partial<
  Pick<
    SampleRecord,
    | 'capturedAt'
    | 'imagePath'
    | 'imageSha256'
    | 'frontmostApp'
    | 'windowTitle'
    | 'captureSource'
    | 'status'
    | 'skipReason'
    | 'analysisStatus'
    | 'analysisAttempts'
    | 'analysisLastFailedAt'
    | 'analysisNextRetryAt'
    | 'errorMessage'
    | 'updatedAt'
  >
>;

export type SamplesRepository = {
  getById(id: string): SampleRecord | null;
  listPendingAnalysisWork(now?: Date | string): SampleRecord[];
  listCapturedWithScreenshots(): SampleRecord[];
  listByCapturedAtRange(
    startInclusive: Date | string,
    endExclusive: Date | string,
  ): SampleRecord[];
  insertCapturedSample(sample: CreateCapturedSampleInput): void;
  insertSkippedSample(sample: CreateSkippedSampleInput): void;
  update(id: string, changes: UpdateSampleInput): void;
  deleteByIds(ids: string[]): void;
};

type SampleRow = {
  id: string;
  captured_at: string;
  image_path: string | null;
  image_sha256: string | null;
  frontmost_app: string | null;
  window_title: string | null;
  capture_source: string;
  status: SampleStatus;
  skip_reason: string | null;
  analysis_status: SampleAnalysisStatus;
  analysis_attempts: number;
  analysis_last_failed_at: string | null;
  analysis_next_retry_at: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
};

const SELECT_BY_ID_SQL = `
  SELECT
    id,
    captured_at,
    image_path,
    image_sha256,
    frontmost_app,
    window_title,
    capture_source,
    status,
    skip_reason,
    analysis_status,
    analysis_attempts,
    analysis_last_failed_at,
    analysis_next_retry_at,
    error_message,
    created_at,
    updated_at
  FROM samples
  WHERE id = ?
`;

const SELECT_PENDING_ANALYSIS_WORK_SQL = `
  SELECT
    id,
    captured_at,
    image_path,
    image_sha256,
    frontmost_app,
    window_title,
    capture_source,
    status,
    skip_reason,
    analysis_status,
    analysis_attempts,
    analysis_last_failed_at,
    analysis_next_retry_at,
    error_message,
    created_at,
    updated_at
  FROM samples
  WHERE status = 'captured'
    AND (
      analysis_status = 'pending'
      OR (
        analysis_status = 'failed'
        AND analysis_attempts < 3
        AND (analysis_next_retry_at IS NULL OR analysis_next_retry_at <= ?)
      )
    )
    AND image_path IS NOT NULL
  ORDER BY captured_at ASC, created_at ASC
`;

const SELECT_CAPTURED_WITH_SCREENSHOTS_SQL = `
  SELECT
    id,
    captured_at,
    image_path,
    image_sha256,
    frontmost_app,
    window_title,
    capture_source,
    status,
    skip_reason,
    analysis_status,
    analysis_attempts,
    analysis_last_failed_at,
    analysis_next_retry_at,
    error_message,
    created_at,
    updated_at
  FROM samples
  WHERE status = 'captured'
    AND image_path IS NOT NULL
  ORDER BY captured_at ASC, created_at ASC
`;

const SELECT_BY_CAPTURED_AT_RANGE_SQL = `
  SELECT
    id,
    captured_at,
    image_path,
    image_sha256,
    frontmost_app,
    window_title,
    capture_source,
    status,
    skip_reason,
    analysis_status,
    analysis_attempts,
    analysis_last_failed_at,
    analysis_next_retry_at,
    error_message,
    created_at,
    updated_at
  FROM samples
  WHERE captured_at >= ?
    AND captured_at < ?
  ORDER BY captured_at ASC, created_at ASC
`;

const INSERT_SAMPLE_SQL = `
  INSERT INTO samples (
    id,
    captured_at,
    image_path,
    image_sha256,
    frontmost_app,
    window_title,
    capture_source,
    status,
    skip_reason,
    analysis_status,
    analysis_attempts,
    analysis_last_failed_at,
    analysis_next_retry_at,
    error_message,
    created_at,
    updated_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`;

export function createSamplesRepository(db: AppDatabase): SamplesRepository {
  const selectByIdStatement = db.prepare<[string], SampleRow>(SELECT_BY_ID_SQL);
  const selectPendingAnalysisWorkStatement = db.prepare<[string], SampleRow>(
    SELECT_PENDING_ANALYSIS_WORK_SQL,
  );
  const selectCapturedWithScreenshotsStatement = db.prepare<[], SampleRow>(
    SELECT_CAPTURED_WITH_SCREENSHOTS_SQL,
  );
  const selectByCapturedAtRangeStatement = db.prepare<
    [string, string],
    SampleRow
  >(SELECT_BY_CAPTURED_AT_RANGE_SQL);
  const insertStatement = db.prepare(INSERT_SAMPLE_SQL);

  return {
    getById(id) {
      const row = selectByIdStatement.get(id);
      return row ? mapRowToSampleRecord(row) : null;
    },
    listPendingAnalysisWork(now = new Date().toISOString()) {
      return selectPendingAnalysisWorkStatement
        .all(toIsoString(now))
        .map(mapRowToSampleRecord);
    },
    listCapturedWithScreenshots() {
      return selectCapturedWithScreenshotsStatement
        .all()
        .map(mapRowToSampleRecord);
    },
    listByCapturedAtRange(startInclusive, endExclusive) {
      return selectByCapturedAtRangeStatement
        .all(toIsoString(startInclusive), toIsoString(endExclusive))
        .map(mapRowToSampleRecord);
    },
    insertCapturedSample(sample) {
      const createdAt = sample.createdAt ?? new Date().toISOString();
      const updatedAt = sample.updatedAt ?? createdAt;

      insertStatement.run(
        sample.id,
        sample.capturedAt,
        sample.imagePath,
        sample.imageSha256,
        sample.frontmostApp ?? null,
        sample.windowTitle ?? null,
        sample.captureSource,
        'captured',
        null,
        'pending',
        0,
        null,
        null,
        null,
        createdAt,
        updatedAt,
      );
    },
    insertSkippedSample(sample) {
      const createdAt = sample.createdAt ?? new Date().toISOString();
      const updatedAt = sample.updatedAt ?? createdAt;

      insertStatement.run(
        sample.id,
        sample.capturedAt,
        null,
        null,
        sample.frontmostApp ?? null,
        sample.windowTitle ?? null,
        sample.captureSource,
        'skipped',
        sample.skipReason,
        'pending',
        0,
        null,
        null,
        null,
        createdAt,
        updatedAt,
      );
    },
    update(id, changes) {
      const statements: string[] = [];
      const values: Array<number | string | null> = [];

      assignUpdate(statements, values, 'captured_at', changes.capturedAt);
      assignUpdate(statements, values, 'image_path', changes.imagePath);
      assignUpdate(statements, values, 'image_sha256', changes.imageSha256);
      assignUpdate(statements, values, 'frontmost_app', changes.frontmostApp);
      assignUpdate(statements, values, 'window_title', changes.windowTitle);
      assignUpdate(statements, values, 'capture_source', changes.captureSource);
      assignUpdate(statements, values, 'status', changes.status);
      assignUpdate(statements, values, 'skip_reason', changes.skipReason);
      assignUpdate(
        statements,
        values,
        'analysis_status',
        changes.analysisStatus,
      );
      assignUpdate(
        statements,
        values,
        'analysis_attempts',
        changes.analysisAttempts,
      );
      assignUpdate(
        statements,
        values,
        'analysis_last_failed_at',
        changes.analysisLastFailedAt,
      );
      assignUpdate(
        statements,
        values,
        'analysis_next_retry_at',
        changes.analysisNextRetryAt,
      );
      assignUpdate(statements, values, 'error_message', changes.errorMessage);

      statements.push('updated_at = ?');
      values.push(changes.updatedAt ?? new Date().toISOString());
      values.push(id);

      db.prepare(`UPDATE samples SET ${statements.join(', ')} WHERE id = ?`).run(
        ...values,
      );
    },
    deleteByIds(ids) {
      if (ids.length === 0) {
        return;
      }

      const placeholders = ids.map(() => '?').join(', ');
      db.prepare(`DELETE FROM samples WHERE id IN (${placeholders})`).run(...ids);
    },
  };
}

function mapRowToSampleRecord(row: SampleRow): SampleRecord {
  return {
    id: row.id,
    capturedAt: row.captured_at,
    imagePath: row.image_path,
    imageSha256: row.image_sha256,
    frontmostApp: row.frontmost_app,
    windowTitle: row.window_title,
    captureSource: row.capture_source,
    status: row.status,
    skipReason: row.skip_reason,
    analysisStatus: row.analysis_status,
    analysisAttempts: row.analysis_attempts,
    analysisLastFailedAt: row.analysis_last_failed_at,
    analysisNextRetryAt: row.analysis_next_retry_at,
    errorMessage: row.error_message,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function assignUpdate(
  statements: string[],
  values: Array<number | string | null>,
  column: string,
  value: number | string | null | undefined,
): void {
  if (value === undefined) {
    return;
  }

  statements.push(`${column} = ?`);
  values.push(value);
}

function toIsoString(value: Date | string): string {
  if (value instanceof Date) {
    return value.toISOString();
  }

  return value;
}
