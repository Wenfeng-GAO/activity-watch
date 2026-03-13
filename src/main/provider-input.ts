import { readFile as readFileFromFs } from 'node:fs/promises';
import { extname } from 'node:path';

import {
  buildScreenshotAnalysisPrompt,
  type ScreenshotAnalysisPromptInput,
} from '../lib/analysis/prompt.js';
import type { ScreenshotAnalysisProviderInput } from '../lib/analysis/provider.js';

export type ScreenshotAnalysisInputReadFile = (
  path: string,
) => Promise<Buffer<ArrayBufferLike> | Uint8Array<ArrayBufferLike>>;

export interface BuildScreenshotAnalysisProviderInputDependencies {
  readFile?: ScreenshotAnalysisInputReadFile;
}

export async function buildScreenshotAnalysisProviderInput(
  input: ScreenshotAnalysisPromptInput,
  dependencies: BuildScreenshotAnalysisProviderInputDependencies = {},
): Promise<ScreenshotAnalysisProviderInput> {
  const readFile = dependencies.readFile ?? readFileFromFs;
  const prompt = buildScreenshotAnalysisPrompt(input);
  const bytes = await readFile(input.screenshotPath);

  return {
    system: prompt.system,
    user: prompt.user,
    screenshot: {
      path: input.screenshotPath,
      mediaType: inferImageMimeType(input.screenshotPath),
      bytes,
    },
    context: {
      capturedAt: input.capturedAt,
      frontmostApp: input.frontmostApp,
      windowTitle: input.windowTitle,
    },
  };
}

function inferImageMimeType(imagePath: string): string {
  switch (extname(imagePath).toLowerCase()) {
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.webp':
      return 'image/webp';
    case '.gif':
      return 'image/gif';
    case '.png':
    default:
      return 'image/png';
  }
}
