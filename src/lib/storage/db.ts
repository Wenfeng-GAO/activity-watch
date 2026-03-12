import { mkdirSync } from 'node:fs';
import path from 'node:path';

import Database from 'better-sqlite3';

import { runMigrations } from './migrations.js';

export type AppDatabase = Database.Database;

export function openDatabase(filename: string): AppDatabase {
  if (filename !== ':memory:') {
    mkdirSync(path.dirname(filename), { recursive: true });
  }

  const db = new Database(filename);
  runMigrations(db);
  return db;
}
