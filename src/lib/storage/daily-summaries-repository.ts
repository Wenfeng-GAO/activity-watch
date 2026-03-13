import type { AppDatabase } from './db.js';

export type DailySummaryStatus = 'pending' | 'success' | 'failed';

export type DailySummaryRecord = {
  id: string;
  day: string;
  markdownPath: string | null;
  status: DailySummaryStatus;
  generatedAt: string | null;
  inputSampleCount: number;
  rawModel: unknown | null;
};

export type CreateDailySummaryInput = {
  id: string;
  day: string;
  markdownPath?: string | null;
  status: DailySummaryStatus;
  generatedAt?: string | null;
  inputSampleCount?: number;
  rawModel?: unknown | null;
};

export type UpdateDailySummaryInput = Partial<
  Pick<
    DailySummaryRecord,
    'markdownPath' | 'status' | 'generatedAt' | 'inputSampleCount' | 'rawModel'
  >
>;

export type DailySummariesRepository = {
  create(summary: CreateDailySummaryInput): void;
  update(id: string, changes: UpdateDailySummaryInput): void;
  getByDay(day: string): DailySummaryRecord | null;
  deleteByDay(day: string): void;
};

type DailySummaryRow = {
  id: string;
  day: string;
  markdown_path: string | null;
  status: DailySummaryStatus;
  generated_at: string | null;
  input_sample_count: number;
  raw_model_json: string | null;
};

const INSERT_SUMMARY_SQL = `
  INSERT INTO daily_summaries (
    id,
    day,
    markdown_path,
    status,
    generated_at,
    input_sample_count,
    raw_model_json
  ) VALUES (?, ?, ?, ?, ?, ?, ?)
`;

const SELECT_BY_DAY_SQL = `
  SELECT
    id,
    day,
    markdown_path,
    status,
    generated_at,
    input_sample_count,
    raw_model_json
  FROM daily_summaries
  WHERE day = ?
`;

export function createDailySummariesRepository(
  db: AppDatabase,
): DailySummariesRepository {
  const insertStatement = db.prepare(INSERT_SUMMARY_SQL);
  const selectByDayStatement = db.prepare<[string], DailySummaryRow>(
    SELECT_BY_DAY_SQL,
  );

  return {
    create(summary) {
      insertStatement.run(
        summary.id,
        summary.day,
        summary.markdownPath ?? null,
        summary.status,
        summary.generatedAt ?? null,
        summary.inputSampleCount ?? 0,
        serializeNullableJson(summary.rawModel),
      );
    },
    update(id, changes) {
      const statements: string[] = [];
      const values: Array<number | string | null> = [];

      assignUpdate(statements, values, 'markdown_path', changes.markdownPath);
      assignUpdate(statements, values, 'status', changes.status);
      assignUpdate(statements, values, 'generated_at', changes.generatedAt);
      assignUpdate(
        statements,
        values,
        'input_sample_count',
        changes.inputSampleCount,
      );

      if (changes.rawModel !== undefined) {
        statements.push('raw_model_json = ?');
        values.push(serializeNullableJson(changes.rawModel));
      }

      if (statements.length === 0) {
        return;
      }

      values.push(id);
      db.prepare(
        `UPDATE daily_summaries SET ${statements.join(', ')} WHERE id = ?`,
      ).run(...values);
    },
    getByDay(day) {
      const row = selectByDayStatement.get(day);
      return row ? mapRowToDailySummaryRecord(row) : null;
    },
    deleteByDay(day) {
      db.prepare('DELETE FROM daily_summaries WHERE day = ?').run(day);
    },
  };
}

function mapRowToDailySummaryRecord(
  row: DailySummaryRow,
): DailySummaryRecord {
  return {
    id: row.id,
    day: row.day,
    markdownPath: row.markdown_path,
    status: row.status,
    generatedAt: row.generated_at,
    inputSampleCount: row.input_sample_count,
    rawModel: parseNullableJson(row.raw_model_json),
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

function serializeNullableJson(value: unknown): string | null {
  return value === undefined || value === null ? null : JSON.stringify(value);
}

function parseNullableJson(value: string | null): unknown | null {
  return value === null ? null : (JSON.parse(value) as unknown);
}
