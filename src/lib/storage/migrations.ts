import type Database from 'better-sqlite3';

export type Migration = {
  id: string;
  statements: string[];
};

const MIGRATIONS: readonly Migration[] = [
  {
    id: '0000_bootstrap',
    statements: [],
  },
  {
    id: '0001_app_settings',
    statements: [
      `
        CREATE TABLE app_settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )
      `,
    ],
  },
  {
    id: '0002_samples',
    statements: [
      `
        CREATE TABLE samples (
          id TEXT PRIMARY KEY,
          captured_at TEXT NOT NULL,
          image_path TEXT,
          image_sha256 TEXT,
          frontmost_app TEXT,
          window_title TEXT,
          capture_source TEXT NOT NULL,
          status TEXT NOT NULL CHECK (status IN ('captured', 'skipped', 'deleted')),
          skip_reason TEXT,
          analysis_status TEXT NOT NULL CHECK (analysis_status IN ('pending', 'success', 'failed')),
          analysis_attempts INTEGER NOT NULL DEFAULT 0,
          error_message TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )
      `,
    ],
  },
  {
    id: '0003_activities',
    statements: [
      `
        CREATE TABLE activities (
          id TEXT PRIMARY KEY,
          sample_id TEXT NOT NULL,
          primary_activity TEXT NOT NULL,
          category TEXT NOT NULL CHECK (category IN ('coding', 'reading', 'writing', 'meeting', 'chat', 'review', 'ops', 'planning', 'browsing', 'unknown')),
          secondary_activity TEXT,
          subject TEXT NOT NULL,
          summary TEXT NOT NULL,
          confidence REAL NOT NULL CHECK (confidence >= 0 AND confidence <= 1),
          evidence_json TEXT,
          raw_model_json TEXT NOT NULL,
          created_at TEXT NOT NULL,
          FOREIGN KEY (sample_id) REFERENCES samples(id)
        )
      `,
    ],
  },
  {
    id: '0004_daily_summaries',
    statements: [
      `
        CREATE TABLE daily_summaries (
          id TEXT PRIMARY KEY,
          day TEXT NOT NULL UNIQUE,
          markdown_path TEXT,
          status TEXT NOT NULL CHECK (status IN ('pending', 'success', 'failed')),
          generated_at TEXT,
          input_sample_count INTEGER NOT NULL DEFAULT 0,
          raw_model_json TEXT
        )
      `,
    ],
  },
  {
    id: '0005_sample_analysis_retry_bookkeeping',
    statements: [
      `
        ALTER TABLE samples
        ADD COLUMN analysis_last_failed_at TEXT
      `,
      `
        ALTER TABLE samples
        ADD COLUMN analysis_next_retry_at TEXT
      `,
    ],
  },
];

const CREATE_MIGRATIONS_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS aw_migrations (
    id TEXT PRIMARY KEY,
    applied_at TEXT NOT NULL
  )
`;

export function runMigrations(db: Database.Database): void {
  db.exec(CREATE_MIGRATIONS_TABLE_SQL);

  const appliedMigrationIds = new Set(
    db
      .prepare<[], { id: string }>('SELECT id FROM aw_migrations ORDER BY id')
      .all()
      .map((row) => row.id),
  );
  const pendingMigrations = MIGRATIONS.filter(
    (migration) => !appliedMigrationIds.has(migration.id),
  );

  if (pendingMigrations.length === 0) {
    return;
  }

  const applyMigrations = db.transaction((migrations: readonly Migration[]) => {
    for (const migration of migrations) {
      for (const statement of migration.statements) {
        db.exec(statement);
      }

      db.prepare(
        'INSERT INTO aw_migrations (id, applied_at) VALUES (?, ?)',
      ).run(migration.id, new Date().toISOString());
    }
  });

  applyMigrations(pendingMigrations);
}
