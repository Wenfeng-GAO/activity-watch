import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';

async function readJson(relativePath) {
  const fileUrl = new URL(relativePath, import.meta.url);
  const text = await readFile(fileUrl, 'utf8');
  return JSON.parse(text);
}

async function readText(relativePath) {
  const fileUrl = new URL(relativePath, import.meta.url);
  return readFile(fileUrl, 'utf8');
}

test('electron-vite config defines main, preload, and renderer entrypoints', async () => {
  const manifest = await readJson('../package.json');
  const configText = await readText('../electron.vite.config.ts');

  assert.equal(manifest.scripts?.dev, 'electron-vite dev');
  assert.equal(manifest.scripts?.build, 'electron-vite build');
  assert.equal(manifest.scripts?.preview, 'electron-vite preview');
  assert.match(configText, /defineConfig/);
  assert.match(configText, /main\s*:/);
  assert.match(configText, /preload\s*:/);
  assert.match(configText, /renderer\s*:/);
  assert.match(configText, /src\/main\/index\.ts/);
  assert.match(configText, /src\/preload\/index\.ts/);
  assert.match(configText, /src\/renderer\/index\.html/);
});
