import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';

async function readJson(relativePath: string) {
  const fileUrl = new URL(relativePath, import.meta.url);
  const text = await readFile(fileUrl, 'utf8');
  return JSON.parse(text) as Record<string, unknown>;
}

describe('TypeScript projects', () => {
  it('are wired through dedicated app and node configs', async () => {
    const manifest = await readJson('../package.json');
    const appTsconfig = await readJson('../tsconfig.json');
    const nodeTsconfig = await readJson('../tsconfig.node.json');
    const scripts = manifest.scripts as Record<string, string> | undefined;
    const appCompilerOptions = appTsconfig.compilerOptions as Record<string, unknown> | undefined;
    const nodeCompilerOptions = nodeTsconfig.compilerOptions as Record<string, unknown> | undefined;
    const appExclude = appTsconfig.exclude as string[] | undefined;
    const nodeInclude = JSON.stringify(nodeTsconfig.include);

    expect(scripts?.typecheck).toBe(
      'tsc --noEmit -p tsconfig.json && tsc --noEmit -p tsconfig.node.json',
    );
    expect(appCompilerOptions?.moduleResolution).toBe('bundler');
    expect(nodeCompilerOptions?.moduleResolution).toBe('NodeNext');
    expect(appExclude).toEqual(
      expect.arrayContaining([
        'src/main/**/*',
        'src/preload/**/*',
        'src/lib/analysis/provider.ts',
        'src/lib/summary/file.ts',
        'src/lib/utils/logger.ts',
        'src/lib/storage/**/*',
      ]),
    );
    expect(nodeInclude).toMatch(/src\/lib\/analysis\/provider\.ts/);
    expect(nodeInclude).toMatch(/src\/lib\/summary\/file\.ts/);
    expect(nodeInclude).toMatch(/src\/main\/\*\*\/\*\.ts/);
    expect(nodeInclude).toMatch(/src\/preload\/\*\*\/\*\.ts/);
    expect(nodeInclude).toMatch(/src\/lib\/utils\/logger\.ts/);
    expect(nodeInclude).toMatch(/src\/lib\/storage\/\*\*\/\*\.ts/);
    expect(nodeInclude).toMatch(/vitest\.config\.ts/);
  });
});
