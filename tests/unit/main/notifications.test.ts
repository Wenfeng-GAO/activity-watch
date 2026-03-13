import { describe, expect, it, vi } from 'vitest';

import { createActivityWatchNotifications } from '../../../src/main/notifications.js';

describe('activity watch notifications', () => {
  it('formats a daily summary success notification', () => {
    const send = vi.fn();
    const notifications = createActivityWatchNotifications({ send });

    notifications.notifySummarySuccess({
      day: '2026-03-12',
      inputSampleCount: 2,
      markdownPath: '/tmp/summaries/2026-03-12.md',
    });

    expect(send).toHaveBeenCalledWith({
      title: 'Daily Summary Ready',
      body: '2026-03-12 summary generated from 2 samples.\nSaved to /tmp/summaries/2026-03-12.md',
    });
  });

  it('formats a critical failure notification with context and the error message', () => {
    const send = vi.fn();
    const notifications = createActivityWatchNotifications({ send });

    notifications.notifyCriticalFailure({
      title: 'Daily Summary Failed',
      context: 'Summary generation failed for 2026-03-12.',
      error: new Error('disk full'),
    });

    expect(send).toHaveBeenCalledWith({
      title: 'Daily Summary Failed',
      body: 'Summary generation failed for 2026-03-12.\ndisk full',
    });
  });

  it('formats a manual capture completion notification', () => {
    const send = vi.fn();
    const notifications = createActivityWatchNotifications({ send });

    notifications.notifyManualCaptureResult({
      status: 'captured',
      capturedAt: '2026-03-13T07:30:00.000Z',
    });

    expect(send).toHaveBeenCalledWith({
      title: 'Capture Complete',
      body: 'Manual capture finished at 07:30 UTC.',
    });
  });
});
