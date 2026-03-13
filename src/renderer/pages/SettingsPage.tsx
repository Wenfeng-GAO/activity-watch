import type { FormEvent } from 'react';

export type SettingsFormState = {
  captureIntervalMinutes: string;
  screenshotRetentionDays: string;
  summaryGenerateTime: string;
  excludedApps: string;
  modelProvider: string;
  modelBaseUrl: string;
  visionModel: string;
  summaryModel: string;
  hasModelApiKey: boolean;
  launchAtLogin: boolean;
};

export type SettingsFormField = keyof SettingsFormState;
export type SettingsFormValue = SettingsFormState[SettingsFormField];

export type SettingsPageProps = {
  appName?: string;
  formState: SettingsFormState;
  isSaving?: boolean;
  statusMessage?: string;
  onFieldChange?: (field: SettingsFormField, value: SettingsFormValue) => void;
  onSave?: () => void | Promise<void>;
};

export function SettingsPage({
  appName = 'Activity Watch',
  formState,
  isSaving = false,
  statusMessage,
  onFieldChange,
  onSave,
}: SettingsPageProps) {
  const readOnly = onFieldChange === undefined;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void onSave?.();
  }

  return (
    <main>
      <header>
        <h1>{appName} Settings</h1>
        <p>
          Adjust capture cadence, retention, summary timing, exclusions, and
          startup behavior.
        </p>
      </header>
      <form onSubmit={handleSubmit}>
        <label>
          <span>Capture Interval (minutes)</span>
          <input
            type="number"
            min="1"
            name="captureIntervalMinutes"
            value={formState.captureIntervalMinutes}
            readOnly={readOnly}
            onChange={(event) =>
              onFieldChange?.('captureIntervalMinutes', event.target.value)
            }
          />
        </label>
        <label>
          <span>Screenshot Retention (days)</span>
          <input
            type="number"
            min="1"
            name="screenshotRetentionDays"
            value={formState.screenshotRetentionDays}
            readOnly={readOnly}
            onChange={(event) =>
              onFieldChange?.('screenshotRetentionDays', event.target.value)
            }
          />
        </label>
        <label>
          <span>Daily Summary Time</span>
          <input
            type="time"
            name="summaryGenerateTime"
            value={formState.summaryGenerateTime}
            readOnly={readOnly}
            onChange={(event) =>
              onFieldChange?.('summaryGenerateTime', event.target.value)
            }
          />
        </label>
        <label>
          <span>Excluded Apps</span>
          <textarea
            name="excludedApps"
            rows={4}
            value={formState.excludedApps}
            readOnly={readOnly}
            onChange={(event) => onFieldChange?.('excludedApps', event.target.value)}
          />
        </label>
        <label>
          <span>Launch at Login</span>
          <input
            type="checkbox"
            name="launchAtLogin"
            checked={formState.launchAtLogin}
            disabled={readOnly}
            onChange={(event) =>
              onFieldChange?.('launchAtLogin', event.target.checked)
            }
          />
        </label>
        <button type="submit" disabled={isSaving}>
          {isSaving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
      {statusMessage ? <p role="status">{statusMessage}</p> : null}
    </main>
  );
}
