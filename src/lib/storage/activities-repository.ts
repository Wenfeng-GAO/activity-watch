import type { AppDatabase } from './db.js';

export type ActivityCategory =
  | 'coding'
  | 'reading'
  | 'writing'
  | 'meeting'
  | 'chat'
  | 'review'
  | 'ops'
  | 'planning'
  | 'browsing'
  | 'unknown';

export type CreateActivityInput = {
  id: string;
  sampleId: string;
  primaryActivity: string;
  category: ActivityCategory;
  secondaryActivity?: string | null;
  subject: string;
  summary: string;
  confidence: number;
  evidence?: string[] | null;
  rawModel: unknown;
  createdAt?: string;
};

export type DailyActivityRecord = {
  id: string;
  sampleId: string;
  capturedAt: string;
  primaryActivity: string;
  category: ActivityCategory;
  secondaryActivity: string | null;
  subject: string;
  summary: string;
  confidence: number;
  evidence: string[] | null;
  rawModel: unknown;
  createdAt: string;
};

export type ActivitiesRepository = {
  create(activity: CreateActivityInput): void;
  listByDay(day: string): DailyActivityRecord[];
  deleteBySampleIds(sampleIds: string[]): number;
};

type DailyActivityRow = {
  id: string;
  sample_id: string;
  captured_at: string;
  primary_activity: string;
  category: ActivityCategory;
  secondary_activity: string | null;
  subject: string;
  summary: string;
  confidence: number;
  evidence_json: string | null;
  raw_model_json: string;
  created_at: string;
};

const INSERT_ACTIVITY_SQL = `
  INSERT INTO activities (
    id,
    sample_id,
    primary_activity,
    category,
    secondary_activity,
    subject,
    summary,
    confidence,
    evidence_json,
    raw_model_json,
    created_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`;

const SELECT_BY_DAY_SQL = `
  SELECT
    activities.id,
    activities.sample_id,
    samples.captured_at,
    activities.primary_activity,
    activities.category,
    activities.secondary_activity,
    activities.subject,
    activities.summary,
    activities.confidence,
    activities.evidence_json,
    activities.raw_model_json,
    activities.created_at
  FROM activities
  INNER JOIN samples ON samples.id = activities.sample_id
  WHERE samples.captured_at >= ?
    AND samples.captured_at < ?
    AND samples.status = 'captured'
    AND samples.analysis_status = 'success'
  ORDER BY samples.captured_at ASC, activities.created_at ASC
`;

export function createActivitiesRepository(
  db: AppDatabase,
): ActivitiesRepository {
  const insertStatement = db.prepare(INSERT_ACTIVITY_SQL);
  const selectByDayStatement = db.prepare<
    [string, string],
    DailyActivityRow
  >(SELECT_BY_DAY_SQL);

  return {
    create(activity) {
      insertStatement.run(
        activity.id,
        activity.sampleId,
        activity.primaryActivity,
        activity.category,
        activity.secondaryActivity ?? null,
        activity.subject,
        activity.summary,
        activity.confidence,
        serializeJson(activity.evidence ?? null),
        serializeJson(activity.rawModel),
        activity.createdAt ?? new Date().toISOString(),
      );
    },
    listByDay(day) {
      const [startOfDay, startOfNextDay] = getLocalDayRange(day);

      return selectByDayStatement
        .all(startOfDay, startOfNextDay)
        .map(mapRowToDailyActivityRecord);
    },
    deleteBySampleIds(sampleIds) {
      if (sampleIds.length === 0) {
        return 0;
      }

      const placeholders = sampleIds.map(() => '?').join(', ');
      const result = db
        .prepare(`DELETE FROM activities WHERE sample_id IN (${placeholders})`)
        .run(...sampleIds);

      return result.changes;
    },
  };
}

function mapRowToDailyActivityRecord(
  row: DailyActivityRow,
): DailyActivityRecord {
  return {
    id: row.id,
    sampleId: row.sample_id,
    capturedAt: row.captured_at,
    primaryActivity: row.primary_activity,
    category: row.category,
    secondaryActivity: row.secondary_activity,
    subject: row.subject,
    summary: row.summary,
    confidence: row.confidence,
    evidence: parseEvidence(row.evidence_json),
    rawModel: JSON.parse(row.raw_model_json) as unknown,
    createdAt: row.created_at,
  };
}

function getLocalDayRange(day: string): [string, string] {
  const match = /^(?<year>\d{4})-(?<month>\d{2})-(?<date>\d{2})$/.exec(day);

  if (!match?.groups) {
    throw new Error(`Invalid day: ${day}`);
  }

  const year = Number(match.groups.year);
  const month = Number(match.groups.month);
  const date = Number(match.groups.date);

  const startOfDay = new Date(year, month - 1, date);

  if (Number.isNaN(startOfDay.getTime())) {
    throw new Error(`Invalid day: ${day}`);
  }

  const startOfNextDay = new Date(year, month - 1, date + 1);

  return [startOfDay.toISOString(), startOfNextDay.toISOString()];
}

function serializeJson(value: unknown): string {
  return JSON.stringify(value);
}

function parseEvidence(value: string | null): string[] | null {
  if (value === null) {
    return null;
  }

  const parsed = JSON.parse(value) as unknown;
  return Array.isArray(parsed) ? parsed.filter(isString) : null;
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}
