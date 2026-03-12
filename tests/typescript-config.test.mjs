import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';

async function readJson(relativePath) {
  const fileUrl = new URL(relativePath, import.meta.url);
  const text = await readFile(fileUrl, 'utf8');
  return JSON.parse(text);
}

test('typescript projects are wired through dedicated app and node configs', async () => {
  const manifest = await readJson('../package.json');
  const appTsconfig = await readJson('../tsconfig.json');
  const nodeTsconfig = await readJson('../tsconfig.node.json');

  assert.equal(
    manifest.scripts?.typecheck,
    'tsc --noEmit -p tsconfig.json && tsc --noEmit -p tsconfig.node.json',
  );
  assert.equal(appTsconfig.compilerOptions?.moduleResolution, 'bundler');
  assert.equal(nodeTsconfig.compilerOptions?.moduleResolution, 'NodeNext');
  assert.deepEqual(appTsconfig.exclude, ['src/main/**/*', 'src/preload/**/*']);
  assert.match(JSON.stringify(nodeTsconfig.include), /src\/main\/\*\*\/\*\.ts/);
  assert.match(JSON.stringify(nodeTsconfig.include), /src\/preload\/\*\*\/\*\.ts/);
});
