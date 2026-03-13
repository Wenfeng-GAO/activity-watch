import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';

async function readJson(relativePath: string) {
  const fileUrl = new URL(relativePath, import.meta.url);
  const text = await readFile(fileUrl, 'utf8');
  return JSON.parse(text) as Record<string, unknown>;
}

async function readText(relativePath: string) {
  const fileUrl = new URL(relativePath, import.meta.url);
  return readFile(fileUrl, 'utf8');
}

describe('electron-vite config', () => {
  it('defines main, preload, and renderer entrypoints', async () => {
    const manifest = await readJson('../package.json');
    const configText = await readText('../electron.vite.config.ts');
    const scripts = manifest.scripts as Record<string, string> | undefined;

    expect(scripts?.dev).toBe('electron-vite dev');
    expect(scripts?.build).toBe('electron-vite build');
    expect(scripts?.preview).toBe('electron-vite preview');
    expect(configText).toMatch(/defineConfig/);
    expect(configText).toMatch(/main\s*:/);
    expect(configText).toMatch(/preload\s*:/);
    expect(configText).toMatch(/renderer\s*:/);
    expect(configText).toMatch(/src\/main\/entry\.ts/);
    expect(configText).toMatch(/src\/preload\/index\.ts/);
    expect(configText).toMatch(/src\/renderer\/index\.html/);
  });
});
