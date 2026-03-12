import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';

async function readText(relativePath) {
  const fileUrl = new URL(relativePath, import.meta.url);
  return readFile(fileUrl, 'utf8');
}

test('preload and renderer entry files define the minimal app shell', async () => {
  const preloadEntry = await readText('../src/preload/index.ts');
  const rendererHtml = await readText('../src/renderer/index.html');
  const rendererMain = await readText('../src/renderer/main.tsx');
  const rendererApp = await readText('../src/renderer/App.tsx');

  assert.match(preloadEntry, /export\s+type\s+ActivityWatchApi/);
  assert.match(preloadEntry, /globalThis/);
  assert.match(rendererHtml, /<div id="root"><\/div>/);
  assert.match(rendererMain, /createRoot/);
  assert.match(rendererMain, /document\.getElementById\('root'\)/);
  assert.match(rendererMain, /<App\s*\/>/);
  assert.match(rendererApp, /Activity Watch/);
});
