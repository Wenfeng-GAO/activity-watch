export interface ScreenshotAnalysisProviderResult {
  provider: string;
  model: string;
  rawText: string;
}

export interface ScreenshotAnalysisProviderInput {
  system: string;
  user: string;
  screenshot: {
    path: string;
    mediaType: string;
    bytes: Buffer<ArrayBufferLike> | Uint8Array<ArrayBufferLike>;
  };
  context: {
    capturedAt: string;
    frontmostApp: string | null;
    windowTitle: string | null;
  };
}

export interface ScreenshotAnalysisProvider {
  analyzeScreenshot(
    input: ScreenshotAnalysisProviderInput,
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

  return {
    async analyzeScreenshot(input) {
      const imageDataUrl = buildImageDataUrl(
        input.screenshot.mediaType,
        input.screenshot.bytes,
      );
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
              content: input.system,
            },
            {
              role: 'user',
              content: [
                {
                  type: 'text',
                  text: input.user,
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
  mediaType: string,
  imageBytes: Buffer<ArrayBufferLike> | Uint8Array<ArrayBufferLike>,
): string {
  const base64 = Buffer.from(imageBytes).toString('base64');

  return `data:${mediaType};base64,${base64}`;
}

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}
