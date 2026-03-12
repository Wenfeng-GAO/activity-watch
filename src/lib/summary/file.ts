import {
  mkdir as mkdirFromFs,
  writeFile as writeFileFromFs,
} from 'node:fs/promises';
import path from 'node:path';

export type SummaryFileWriterFs = {
  mkdir(dir: string, options?: { recursive?: boolean }): Promise<unknown>;
  writeFile(
    filePath: string,
    content: string,
    encoding: BufferEncoding,
  ): Promise<unknown>;
};

export type WriteDailySummaryFileInput = {
  summariesDir: string;
  day: string;
  markdown: string;
  fs?: SummaryFileWriterFs;
};

export async function writeDailySummaryFile(
  input: WriteDailySummaryFileInput,
): Promise<string> {
  const fs = input.fs ?? {
    mkdir: mkdirFromFs,
    writeFile: writeFileFromFs,
  };
  const filePath = path.join(input.summariesDir, `${input.day}.md`);

  await fs.mkdir(input.summariesDir, { recursive: true });
  await fs.writeFile(filePath, input.markdown, 'utf8');

  return filePath;
}
