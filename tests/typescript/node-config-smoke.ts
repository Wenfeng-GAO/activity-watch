import { readFile } from 'node:fs/promises';

export async function readManifestName(): Promise<string> {
  const manifestUrl = new URL('../../package.json', import.meta.url);
  const manifestText = await readFile(manifestUrl, 'utf8');
  return JSON.parse(manifestText).name as string;
}
