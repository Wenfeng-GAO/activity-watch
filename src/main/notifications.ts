export type NotificationPayload = {
  title: string;
  body: string;
};

export type NotificationSender = (
  payload: NotificationPayload,
) => void | Promise<void>;

export type SummarySuccessNotificationInput = {
  day: string;
  inputSampleCount: number;
  markdownPath: string;
};

export type CriticalFailureNotificationInput = {
  title: string;
  context: string;
  error: unknown;
};

export type ManualCaptureResultNotificationInput = {
  status: 'captured' | 'skipped';
  capturedAt: string;
};

export type ActivityWatchNotifications = {
  notifyManualCaptureResult(
    input: ManualCaptureResultNotificationInput,
  ): void | Promise<void>;
  notifySummarySuccess(
    input: SummarySuccessNotificationInput,
  ): void | Promise<void>;
  notifyCriticalFailure(
    input: CriticalFailureNotificationInput,
  ): void | Promise<void>;
};

export type CreateActivityWatchNotificationsDependencies = {
  send?: NotificationSender;
};

const defaultSend: NotificationSender = async (payload) => {
  const { Notification } = await import('electron');

  if (typeof Notification !== 'function') {
    return;
  }

  new Notification(payload).show();
};

export function createActivityWatchNotifications(
  dependencies: CreateActivityWatchNotificationsDependencies = {},
): ActivityWatchNotifications {
  const send = dependencies.send ?? defaultSend;

  return {
    notifyManualCaptureResult(input) {
      send?.({
        title: input.status === 'captured' ? 'Capture Complete' : 'Capture Skipped',
        body: `Manual capture finished at ${formatUtcTime(input.capturedAt)} UTC.`,
      });
    },
    notifySummarySuccess(input) {
      send?.({
        title: 'Daily Summary Ready',
        body: `${input.day} summary generated from ${input.inputSampleCount} samples.\nSaved to ${input.markdownPath}`,
      });
    },
    notifyCriticalFailure(input) {
      send?.({
        title: input.title,
        body: `${input.context}\n${getErrorMessage(input.error)}`,
      });
    },
  };
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
}

function formatUtcTime(isoTimestamp: string): string {
  return isoTimestamp.slice(11, 16);
}
