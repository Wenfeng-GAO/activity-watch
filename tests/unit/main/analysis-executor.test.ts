import { describe, expect, it, vi } from 'vitest';

import type { ScreenshotAnalysisProviderInput } from '../../../src/lib/analysis/provider';
import { executeSampleAnalysis } from '../../../src/main/analysis-executor';

describe('executeSampleAnalysis', () => {
  function createProviderInput(): ScreenshotAnalysisProviderInput {
    return {
      system: 'Return JSON only.',
      user: 'Frontmost app: Code',
      screenshot: {
        path: '/tmp/screenshots/2026-03-13/sample-1.png',
        mediaType: 'image/png',
        bytes: Buffer.from('sample-image'),
      },
      context: {
        capturedAt: '2026-03-13T09:00:00.000Z',
        frontmostApp: 'Code',
        windowTitle: 'activity-watch - analysis-executor.ts',
      },
    };
  }

  it('builds provider input, validates the response schema, and marks the sample successful', async () => {
    const samplesRepository = {
      update: vi.fn(),
    };
    const providerInput = createProviderInput();
    const buildProviderInput = vi.fn(async () => providerInput);
    const provider = {
      analyzeScreenshot: vi.fn(async () => ({
        provider: 'openai-compatible',
        model: 'gpt-4.1-mini',
        rawText: JSON.stringify({
          primary_activity: ' Coding ',
          category: 'coding',
          secondary_activity: ' coding ',
          subject: ' activity-watch ',
          summary: ' Working on the single-sample executor. ',
          confidence: 0.88,
          evidence: ['VS Code', 'Terminal', 'VS Code'],
        }),
      })),
    };

    await expect(
      executeSampleAnalysis(
        {
          samplesRepository,
          provider,
          buildProviderInput,
          now: () => new Date('2026-03-13T09:00:15.000Z'),
        },
        {
          id: 'sample-analysis-1',
          capturedAt: '2026-03-13T09:00:00.000Z',
          imagePath: '/tmp/screenshots/2026-03-13/sample-1.png',
          frontmostApp: 'Code',
          windowTitle: 'activity-watch - analysis-executor.ts',
          analysisAttempts: 0,
        },
      ),
    ).resolves.toEqual({
      status: 'success',
      sampleId: 'sample-analysis-1',
      rawModel: {
        primary_activity: ' Coding ',
        category: 'coding',
        secondary_activity: ' coding ',
        subject: ' activity-watch ',
        summary: ' Working on the single-sample executor. ',
        confidence: 0.88,
        evidence: ['VS Code', 'Terminal', 'VS Code'],
      },
      normalized: {
        primaryActivity: 'Coding',
        category: 'coding',
        secondaryActivity: null,
        subject: 'activity-watch',
        summary: 'Working on the single-sample executor.',
        confidence: 0.88,
        evidence: ['VS Code', 'Terminal'],
      },
      providerResult: {
        provider: 'openai-compatible',
        model: 'gpt-4.1-mini',
        rawText: JSON.stringify({
          primary_activity: ' Coding ',
          category: 'coding',
          secondary_activity: ' coding ',
          subject: ' activity-watch ',
          summary: ' Working on the single-sample executor. ',
          confidence: 0.88,
          evidence: ['VS Code', 'Terminal', 'VS Code'],
        }),
      },
    });

    expect(buildProviderInput).toHaveBeenCalledWith({
      screenshotPath: '/tmp/screenshots/2026-03-13/sample-1.png',
      capturedAt: '2026-03-13T09:00:00.000Z',
      frontmostApp: 'Code',
      windowTitle: 'activity-watch - analysis-executor.ts',
    });
    expect(provider.analyzeScreenshot).toHaveBeenCalledWith(providerInput);
    expect(samplesRepository.update).toHaveBeenCalledWith('sample-analysis-1', {
      analysisStatus: 'success',
      analysisAttempts: 1,
      analysisLastFailedAt: null,
      analysisNextRetryAt: null,
      errorMessage: null,
    });
  });

  it('marks the sample failed when the provider payload does not satisfy the schema', async () => {
    const samplesRepository = {
      update: vi.fn(),
    };
    const providerInput = createProviderInput();
    const buildProviderInput = vi.fn(async () => providerInput);
    const provider = {
      analyzeScreenshot: vi.fn(async () => ({
        provider: 'openai-compatible',
        model: 'gpt-4.1-mini',
        rawText: JSON.stringify({
          primary_activity: 'Coding',
          category: 'coding',
          secondary_activity: null,
          subject: 'activity-watch',
          summary: '',
          confidence: 1.2,
          evidence: null,
        }),
      })),
    };

    await expect(
      executeSampleAnalysis(
        {
          samplesRepository,
          provider,
          buildProviderInput,
          now: () => new Date('2026-03-13T09:10:15.000Z'),
        },
        {
          id: 'sample-analysis-2',
          capturedAt: '2026-03-13T09:10:00.000Z',
          imagePath: '/tmp/screenshots/2026-03-13/sample-2.png',
          frontmostApp: 'Code',
          windowTitle: 'activity-watch - invalid-schema.ts',
          analysisAttempts: 2,
        },
      ),
    ).resolves.toEqual({
      status: 'failed',
      sampleId: 'sample-analysis-2',
      errorMessage: expect.stringContaining('summary'),
    });

    expect(samplesRepository.update).toHaveBeenCalledWith('sample-analysis-2', {
      analysisStatus: 'failed',
      analysisAttempts: 3,
      analysisLastFailedAt: '2026-03-13T09:10:15.000Z',
      analysisNextRetryAt: null,
      errorMessage: expect.stringContaining('summary'),
    });
  });

  it('stores next retry eligibility bookkeeping for retryable analysis failures', async () => {
    const samplesRepository = {
      update: vi.fn(),
    };
    const providerInput = createProviderInput();
    const buildProviderInput = vi.fn(async () => providerInput);
    const provider = {
      analyzeScreenshot: vi.fn(async () => {
        throw new Error('provider unavailable');
      }),
    };

    await expect(
      executeSampleAnalysis(
        {
          samplesRepository,
          provider,
          buildProviderInput,
          now: () => new Date('2026-03-13T09:30:00.000Z'),
        },
        {
          id: 'sample-analysis-3',
          capturedAt: '2026-03-13T09:29:00.000Z',
          imagePath: '/tmp/screenshots/2026-03-13/sample-3.png',
          frontmostApp: 'Code',
          windowTitle: 'activity-watch - retry.ts',
          analysisAttempts: 0,
        },
      ),
    ).resolves.toEqual({
      status: 'failed',
      sampleId: 'sample-analysis-3',
      errorMessage: 'provider unavailable',
    });

    expect(samplesRepository.update).toHaveBeenCalledWith('sample-analysis-3', {
      analysisStatus: 'failed',
      analysisAttempts: 1,
      analysisLastFailedAt: '2026-03-13T09:30:00.000Z',
      analysisNextRetryAt: '2026-03-13T09:31:00.000Z',
      errorMessage: 'provider unavailable',
    });
  });

  it('normalizes invalid categories to unknown instead of failing the sample', async () => {
    const samplesRepository = {
      update: vi.fn(),
    };
    const providerInput = createProviderInput();
    const buildProviderInput = vi.fn(async () => providerInput);
    const provider = {
      analyzeScreenshot: vi.fn(async () => ({
        provider: 'openai-compatible',
        model: 'gpt-4.1-mini',
        rawText: JSON.stringify({
          primary_activity: ' triaging notifications ',
          category: 'email',
          secondary_activity: ' sorting labels ',
          subject: ' inbox ',
          summary: ' Reviewing recent message traffic. ',
          confidence: 0.88,
          evidence: ['Mail', 'Notification Center'],
        }),
      })),
    };

    await expect(
      executeSampleAnalysis(
        {
          samplesRepository,
          provider,
          buildProviderInput,
          now: () => new Date('2026-03-13T10:00:15.000Z'),
        },
        {
          id: 'sample-analysis-4',
          capturedAt: '2026-03-13T10:00:00.000Z',
          imagePath: '/tmp/screenshots/2026-03-13/sample-4.png',
          frontmostApp: 'Mail',
          windowTitle: 'Inbox',
          analysisAttempts: 1,
        },
      ),
    ).resolves.toEqual({
      status: 'success',
      sampleId: 'sample-analysis-4',
      rawModel: {
        primary_activity: ' triaging notifications ',
        category: 'email',
        secondary_activity: ' sorting labels ',
        subject: ' inbox ',
        summary: ' Reviewing recent message traffic. ',
        confidence: 0.88,
        evidence: ['Mail', 'Notification Center'],
      },
      normalized: {
        primaryActivity: 'unknown',
        category: 'unknown',
        secondaryActivity: null,
        subject: 'inbox',
        summary: 'Reviewing recent message traffic.',
        confidence: 0.88,
        evidence: ['Mail', 'Notification Center'],
      },
      providerResult: {
        provider: 'openai-compatible',
        model: 'gpt-4.1-mini',
        rawText: JSON.stringify({
          primary_activity: ' triaging notifications ',
          category: 'email',
          secondary_activity: ' sorting labels ',
          subject: ' inbox ',
          summary: ' Reviewing recent message traffic. ',
          confidence: 0.88,
          evidence: ['Mail', 'Notification Center'],
        }),
      },
    });

    expect(samplesRepository.update).toHaveBeenCalledWith('sample-analysis-4', {
      analysisStatus: 'success',
      analysisAttempts: 2,
      analysisLastFailedAt: null,
      analysisNextRetryAt: null,
      errorMessage: null,
    });
  });
});
