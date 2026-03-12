import { readFile as readFileFromFs } from 'node:fs/promises';
import { extname } from 'node:path';

import type { ScreenshotAnalysisPrompt } from './prompt.js';

export interface ScreenshotAnalysisProviderResult {
  provider: string;
  model: string;
  rawText: string;
}

export interface ScreenshotAnalysisProvider {
  analyzeScreenshot(
    prompt: ScreenshotAnalysisPrompt,
  ): Promise<ScreenshotAnalysisProviderResult>;
}

export type OpenAiCompatibleFetch = (
  input: string,
  init?: RequestInit,
) => Promise<Response>;

export type ReadFileLike = (
  path: string,
) => Promise<Buffer<ArrayBufferLike> | Uint8Array<ArrayBufferLike>>;

export interface OpenAiCompatibleVisionProviderOptions {
  apiKey: string;
  baseUrl: string;
  model: string;
  fetch?: OpenAiCompatibleFetch;
  readFile?: ReadFileLike;
}

interface OpenAiCompatibleChatCompletionResponse {
  choices?: Array<{
    message?: {
      content?:
        | string
        | Array<{
            type?: string;
            text?: string;
          }>;
    };
  }>;
}

export class VisionProviderError extends Error {
  readonly code: string;

  constructor(message: string, code: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'VisionProviderError';
    this.code = code;
  }
}

export function createOpenAiCompatibleVisionProvider(
  options: OpenAiCompatibleVisionProviderOptions,
): ScreenshotAnalysisProvider {
  const fetchImpl = options.fetch ?? globalThis.fetch;
  const readFile = options.readFile ?? readFileFromFs;

  return {
    async analyzeScreenshot(prompt) {
      const imageBytes = await readFile(prompt.imagePath);
      const imageDataUrl = buildImageDataUrl(prompt.imagePath, imageBytes);
      const url = `${trimTrailingSlash(options.baseUrl)}/chat/completions`;

      const response = await fetchImpl(url, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${options.apiKey}`,
        },
        body: JSON.stringify({
          model: options.model,
          messages: [
            {
              role: 'system',
              content: prompt.system,
            },
            {
              role: 'user',
              content: [
                {
                  type: 'text',
                  text: prompt.user,
                },
                {
                  type: 'image_url',
                  image_url: {
                    url: imageDataUrl,
                  },
                },
              ],
            },
          ],
        }),
      });

      if (!response.ok) {
        throw new VisionProviderError(
          `Vision provider request failed with status ${response.status}.`,
          'vision-provider-request-failed',
        );
      }

      const payload =
        (await response.json()) as OpenAiCompatibleChatCompletionResponse;
      const rawText = extractFirstAssistantText(payload);

      if (rawText === null) {
        throw new VisionProviderError(
          'Vision provider response did not contain assistant text.',
          'vision-provider-empty-response',
        );
      }

      return {
        provider: 'openai-compatible',
        model: options.model,
        rawText,
      };
    },
  };
}

function extractFirstAssistantText(
  payload: OpenAiCompatibleChatCompletionResponse,
): string | null {
  const content = payload.choices?.[0]?.message?.content;

  if (typeof content === 'string') {
    return content;
  }

  if (Array.isArray(content)) {
    const textPart = content.find(
      (part) => part.type === 'text' && typeof part.text === 'string',
    );

    return textPart?.text ?? null;
  }

  return null;
}

function buildImageDataUrl(
  imagePath: string,
  imageBytes: Buffer<ArrayBufferLike> | Uint8Array<ArrayBufferLike>,
): string {
  const mimeType = inferImageMimeType(imagePath);
  const base64 = Buffer.from(imageBytes).toString('base64');

  return `data:${mimeType};base64,${base64}`;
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

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}
