import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';

async function readText(relativePath: string) {
  const fileUrl = new URL(relativePath, import.meta.url);
  return readFile(fileUrl, 'utf8');
}

describe('preload and renderer entry files', () => {
  it('define the minimal app shell', async () => {
    const preloadEntry = await readText('../src/preload/index.ts');
    const rendererHtml = await readText('../src/renderer/index.html');
    const rendererMain = await readText('../src/renderer/main.tsx');
    const rendererApp = await readText('../src/renderer/App.tsx');

    expect(preloadEntry).toMatch(/export\s+type\s+ActivityWatchApi/);
    expect(preloadEntry).toMatch(/globalThis/);
    expect(rendererHtml).toMatch(/<div id="root"><\/div>/);
    expect(rendererMain).toMatch(/createRoot/);
    expect(rendererMain).toMatch(/document\.getElementById\('root'\)/);
    expect(rendererMain).toMatch(/<App\s*\/>/);
    expect(rendererApp).toMatch(/Activity Watch/);
  });
});
