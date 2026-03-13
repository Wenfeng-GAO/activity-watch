import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';

async function readJson(relativePath: string) {
  const fileUrl = new URL(relativePath, import.meta.url);
  const text = await readFile(fileUrl, 'utf8');
  return JSON.parse(text) as Record<string, unknown>;
}

describe('electron-builder config', () => {
  it('defines an unsigned macOS app package from electron-vite output', async () => {
    const manifest = await readJson('../package.json');
    const config = await readJson('../electron-builder.json');
    const devDependencies = manifest.devDependencies as Record<string, string> | undefined;
    const directories = config.directories as Record<string, string> | undefined;
    const mac = config.mac as
      | {
          target?: string[];
          identity?: null;
        }
      | undefined;

    expect(manifest.main).toBe('out/main/index.js');
    expect(typeof devDependencies?.['electron-builder']).toBe('string');
    expect(config.productName).toBe('Activity Watch');
    expect(typeof config.appId).toBe('string');
    expect(directories?.output).toBe('dist');
    expect(config.files).toEqual(expect.arrayContaining(['out/**/*', 'package.json']));
    expect(config.asar).toBe(true);
    expect(mac?.target).toEqual(expect.arrayContaining(['dir']));
    expect(mac?.identity).toBeNull();
  });
});
