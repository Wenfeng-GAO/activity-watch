import type { FormEvent } from 'react';

export type SettingsSaveStatus =
  | {
      status: 'idle';
      message?: string;
    }
  | {
      status: 'saving' | 'success' | 'failure';
      message: string;
    };

export type SettingsConnectionStatus =
  | {
      status: 'idle';
    }
  | {
      status: 'testing';
      message: string;
    }
  | {
      status: 'success' | 'failure';
      message: string;
      details?: string;
    };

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
  statusMessage?: string;
  saveStatus?: SettingsSaveStatus;
  connectionStatus?: SettingsConnectionStatus;
  onFieldChange?: (field: SettingsFormField, value: SettingsFormValue) => void;
  onSave?: () => void | Promise<void>;
  onTestConnection?: () => void | Promise<void>;
};

export function SettingsPage({
  appName = 'Activity Watch',
  formState,
  statusMessage,
  saveStatus = { status: 'idle' },
  connectionStatus = { status: 'idle' },
  onFieldChange,
  onSave,
  onTestConnection,
}: SettingsPageProps) {
  const readOnly = onFieldChange === undefined;
  const isSaving = saveStatus.status === 'saving';
  const isTesting = connectionStatus.status === 'testing';

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void onSave?.();
  }

  return (
    <main>
      <header>
        <h1>{appName} Settings</h1>
        <p>
          Adjust model connectivity, capture cadence, retention, summary
          timing, exclusions, and startup behavior.
        </p>
      </header>
      <form onSubmit={handleSubmit}>
        <section aria-label="Model Configuration">
          <h2>Model Configuration</h2>
          <label>
            <span>Provider</span>
            <select
              name="modelProvider"
              value={formState.modelProvider}
              disabled={readOnly}
              onChange={(event) =>
                onFieldChange?.('modelProvider', event.target.value)
              }
            >
              <option value="openai-compatible">OpenAI-Compatible</option>
            </select>
          </label>
          <label>
            <span>Base URL</span>
            <input
              type="url"
              name="modelBaseUrl"
              value={formState.modelBaseUrl}
              readOnly={readOnly}
              onChange={(event) =>
                onFieldChange?.('modelBaseUrl', event.target.value)
              }
            />
          </label>
          <label>
            <span>Vision Model</span>
            <input
              type="text"
              name="visionModel"
              value={formState.visionModel}
              readOnly={readOnly}
              onChange={(event) =>
                onFieldChange?.('visionModel', event.target.value)
              }
            />
          </label>
          <label>
            <span>Summary Model</span>
            <input
              type="text"
              name="summaryModel"
              value={formState.summaryModel}
              readOnly={readOnly}
              onChange={(event) =>
                onFieldChange?.('summaryModel', event.target.value)
              }
            />
          </label>
          <div>
            <span>Model API Key</span>
            <p>{getModelApiKeyStatusMessage(formState.hasModelApiKey)}</p>
          </div>
          <button
            type="button"
            disabled={readOnly || isTesting}
            onClick={() => {
              void onTestConnection?.();
            }}
          >
            {isTesting ? 'Testing...' : 'Test Connection'}
          </button>
        </section>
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
      {renderConnectionStatus(connectionStatus)}
      {renderSaveStatus(saveStatus)}
    </main>
  );
}

function getModelApiKeyStatusMessage(hasModelApiKey: boolean) {
  return hasModelApiKey
    ? 'Stored securely in Keychain.'
    : 'No API key stored.';
}

function renderSaveStatus(saveStatus: SettingsSaveStatus) {
  if (saveStatus.status === 'idle') {
    return null;
  }

  if (saveStatus.status === 'failure') {
    return <p role="alert">{saveStatus.message}</p>;
  }

  return <p role="status">{saveStatus.message}</p>;
}

function renderConnectionStatus(connectionStatus: SettingsConnectionStatus) {
  if (connectionStatus.status === 'idle') {
    return null;
  }

  if (connectionStatus.status === 'failure') {
    return (
      <div role="alert">
        <p>{connectionStatus.message}</p>
        {connectionStatus.details ? <p>{connectionStatus.details}</p> : null}
      </div>
    );
  }

  return (
    <div role="status">
      <p>{connectionStatus.message}</p>
      {'details' in connectionStatus && connectionStatus.details ? (
        <p>{connectionStatus.details}</p>
      ) : null}
    </div>
  );
}
