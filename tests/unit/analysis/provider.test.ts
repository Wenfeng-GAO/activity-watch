import { describe, expect, it, vi } from 'vitest';

import {
  createOpenAiCompatibleVisionProvider,
  type OpenAiCompatibleFetch,
} from '../../../src/lib/analysis/provider';

describe('createOpenAiCompatibleVisionProvider', () => {
  it('maps screenshot prompts into an OpenAI-compatible chat completions request', async () => {
    const fetchImpl: OpenAiCompatibleFetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content:
                  '{"primary_activity":"coding","category":"coding","secondary_activity":null,"subject":"activity-watch","summary":"Working in the repo.","confidence":0.9,"evidence":["VS Code is open"]}',
              },
            },
          ],
        }),
        {
          status: 200,
          headers: {
            'content-type': 'application/json',
          },
        },
      ),
    );
    const provider = createOpenAiCompatibleVisionProvider({
      apiKey: 'test-key',
      baseUrl: 'https://example.com/v1',
      model: 'gpt-4.1-mini',
      fetch: fetchImpl,
    });
    const input = {
      system: 'Return JSON only.',
      user: 'Frontmost app: Visual Studio Code',
      screenshot: {
        path: '/tmp/activity-watch/capture.png',
        mediaType: 'image/png',
        bytes: Buffer.from('png-bytes'),
      },
      context: {
        capturedAt: '2026-03-12T10:00:00.000Z',
        frontmostApp: 'Visual Studio Code',
        windowTitle: 'activity-watch - provider.ts',
      },
    };

    await provider.analyzeScreenshot(input);
    expect(fetchImpl).toHaveBeenCalledTimes(1);

    const [url, init] = vi.mocked(fetchImpl).mock.calls[0] ?? [];
    const body = JSON.parse(String(init?.body)) as {
      model: string;
      messages: Array<{
        role: string;
        content: string | Array<Record<string, unknown>>;
      }>;
    };

    expect(url).toBe('https://example.com/v1/chat/completions');
    expect(init?.method).toBe('POST');
    expect(init?.headers).toEqual({
      'content-type': 'application/json',
      authorization: 'Bearer test-key',
    });
    expect(body.model).toBe('gpt-4.1-mini');
    expect(body.messages).toHaveLength(2);
    expect(body.messages[0]).toEqual({
      role: 'system',
      content: input.system,
    });
    expect(body.messages[1]).toEqual({
      role: 'user',
      content: [
        {
          type: 'text',
          text: input.user,
        },
        {
          type: 'image_url',
          image_url: {
            url: 'data:image/png;base64,cG5nLWJ5dGVz',
          },
        },
      ],
    });
  });

  it('returns the first assistant text payload from the provider response', async () => {
    const provider = createOpenAiCompatibleVisionProvider({
      apiKey: 'test-key',
      baseUrl: 'https://example.com/v1/',
      model: 'gpt-4.1-mini',
      fetch: vi.fn(async () =>
        new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: [
                    {
                      type: 'text',
                      text: '{"category":"coding"}',
                    },
                  ],
                },
              },
            ],
          }),
          {
            status: 200,
            headers: {
              'content-type': 'application/json',
            },
          },
        ),
      ),
    });
    const input = {
      system: 'Return JSON only.',
      user: 'Frontmost app: Visual Studio Code',
      screenshot: {
        path: '/tmp/activity-watch/capture.png',
        mediaType: 'image/png',
        bytes: Buffer.from('png-bytes'),
      },
      context: {
        capturedAt: '2026-03-12T10:00:00.000Z',
        frontmostApp: 'Visual Studio Code',
        windowTitle: null,
      },
    };

    await expect(provider.analyzeScreenshot(input)).resolves.toEqual({
      model: 'gpt-4.1-mini',
      provider: 'openai-compatible',
      rawText: '{"category":"coding"}',
    });
  });
});
