import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';

const REQUIRED_SCRIPTS = ['dev', 'build', 'preview', 'typecheck', 'test'];
const REQUIRED_DEPENDENCIES = ['electron', 'react', 'react-dom'];
const REQUIRED_DEV_DEPENDENCIES = [
  'electron-vite',
  'typescript',
  'vitest',
];

test('package manifest exposes the desktop app toolchain entrypoints', async () => {
  const manifestText = await readFile(new URL('../package.json', import.meta.url), 'utf8');
  const manifest = JSON.parse(manifestText);

  for (const script of REQUIRED_SCRIPTS) {
    assert.equal(typeof manifest.scripts?.[script], 'string', `missing script ${script}`);
  }

  for (const dependency of REQUIRED_DEPENDENCIES) {
    assert.equal(
      typeof manifest.dependencies?.[dependency],
      'string',
      `missing dependency ${dependency}`,
    );
  }

  for (const dependency of REQUIRED_DEV_DEPENDENCIES) {
    assert.equal(
      typeof manifest.devDependencies?.[dependency],
      'string',
      `missing dev dependency ${dependency}`,
    );
  }
});
