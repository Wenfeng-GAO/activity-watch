import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';

const REQUIRED_SCRIPTS = [
  'dev',
  'build',
  'preview',
  'typecheck',
  'test',
  'verify:release-candidate',
  'package:mac:unsigned',
];
const REQUIRED_DEPENDENCIES = ['better-sqlite3', 'react', 'react-dom', 'zod'];
const REQUIRED_DEV_DEPENDENCIES = [
  'electron',
  'electron-builder',
  'electron-vite',
  'typescript',
  'vitest',
];

describe('package manifest', () => {
  it('exposes the desktop app toolchain entrypoints', async () => {
    const manifestText = await readFile(new URL('../package.json', import.meta.url), 'utf8');
    const manifest = JSON.parse(manifestText) as {
      scripts?: Record<string, string>;
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };

    for (const script of REQUIRED_SCRIPTS) {
      expect(typeof manifest.scripts?.[script]).toBe('string');
    }

    expect(manifest.scripts?.test).toBe('vitest run');
    expect(manifest.scripts?.['verify:release-candidate']).toBe(
      "npm run typecheck && npm run build && npx vitest run tests/integration/onboarding-workflow.test.ts tests/integration/settings-tray-workflow.test.ts tests/integration/full-workflow.test.ts && npx vitest run $(git ls-files -- 'tests/**/*.test.ts' 'tests/*.test.ts')",
    );
    expect(manifest.scripts?.['package:mac:unsigned']).toBe(
      'npm run build && electron-builder --config electron-builder.json --dir --mac --publish never',
    );

    for (const dependency of REQUIRED_DEPENDENCIES) {
      expect(typeof manifest.dependencies?.[dependency]).toBe('string');
    }

    expect(manifest.dependencies?.electron).toBeUndefined();

    for (const dependency of REQUIRED_DEV_DEPENDENCIES) {
      expect(typeof manifest.devDependencies?.[dependency]).toBe('string');
    }
  });
});
