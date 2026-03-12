import { access } from 'node:fs/promises';
import { constants } from 'node:fs';
import { describe, expect, it } from 'vitest';

async function fileExists(relativePath: string) {
  const fileUrl = new URL(relativePath, import.meta.url);

  try {
    await access(fileUrl, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

describe('vitest bootstrap', () => {
  it('keeps a dedicated config and smoke test entrypoint', async () => {
    expect(await fileExists('../vitest.config.ts')).toBe(true);
    expect(await fileExists('./smoke/app-shell.test.ts')).toBe(true);
  });
});
