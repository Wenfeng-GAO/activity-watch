import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync, type StatementSync } from 'node:sqlite';

import { runMigrations } from './migrations.js';

export type AppBindValue =
  | null
  | number
  | bigint
  | string
  | NodeJS.ArrayBufferView;

export type AppBindParameters = readonly AppBindValue[];

export type AppRunResult = {
  changes: number;
  lastInsertRowid: number | bigint;
};

export type AppStatement<
  TBind extends AppBindParameters = AppBindParameters,
  TRow extends Record<string, unknown> = Record<string, unknown>,
> = {
  run(...params: TBind): AppRunResult;
  get(...params: TBind): TRow | undefined;
  all(...params: TBind): TRow[];
};

export type AppDatabase = {
  exec(sql: string): void;
  prepare<
    TBind extends AppBindParameters = AppBindParameters,
    TRow extends Record<string, unknown> = Record<string, unknown>,
  >(sql: string): AppStatement<TBind, TRow>;
  transaction<TArgs extends readonly unknown[], TResult>(
    fn: (...args: TArgs) => TResult,
  ): (...args: TArgs) => TResult;
  close(): void;
};

export function openDatabase(filename: string): AppDatabase {
  if (filename !== ':memory:') {
    mkdirSync(path.dirname(filename), { recursive: true });
  }

  const db = new NodeSqliteDatabase(new DatabaseSync(filename));
  runMigrations(db);
  return db;
}

class NodeSqliteDatabase implements AppDatabase {
  constructor(private readonly database: DatabaseSync) {}

  exec(sql: string): void {
    this.database.exec(sql);
  }

  prepare<
    TBind extends AppBindParameters = AppBindParameters,
    TRow extends Record<string, unknown> = Record<string, unknown>,
  >(sql: string): AppStatement<TBind, TRow> {
    return new NodeSqliteStatement<TBind, TRow>(this.database.prepare(sql));
  }

  transaction<TArgs extends readonly unknown[], TResult>(
    fn: (...args: TArgs) => TResult,
  ): (...args: TArgs) => TResult {
    return (...args: TArgs) => {
      this.database.exec('BEGIN');

      try {
        const result = fn(...args);
        this.database.exec('COMMIT');
        return result;
      } catch (error) {
        try {
          this.database.exec('ROLLBACK');
        } catch {
          // Preserve the original transaction failure when rollback also errors.
        }

        throw error;
      }
    };
  }

  close(): void {
    this.database.close();
  }
}

class NodeSqliteStatement<
  TBind extends AppBindParameters,
  TRow extends Record<string, unknown>,
> implements AppStatement<TBind, TRow> {
  constructor(private readonly statement: StatementSync) {}

  run(...params: TBind): AppRunResult {
    const result = this.statement.run(...params);

    return {
      changes: toSafeNumber(result.changes),
      lastInsertRowid: result.lastInsertRowid,
    };
  }

  get(...params: TBind): TRow | undefined {
    return this.statement.get(...params) as TRow | undefined;
  }

  all(...params: TBind): TRow[] {
    return this.statement.all(...params) as TRow[];
  }
}

function toSafeNumber(value: number | bigint): number {
  if (typeof value === 'number') {
    return value;
  }

  const converted = Number(value);

  if (!Number.isSafeInteger(converted)) {
    throw new RangeError(`SQLite integer exceeds safe JavaScript range: ${value}`);
  }

  return converted;
}
