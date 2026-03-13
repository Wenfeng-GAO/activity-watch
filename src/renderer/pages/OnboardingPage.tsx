import {
  ACTIVITY_WATCH_ONBOARDING_STEPS,
  type ActivityWatchOnboardingModelConfig,
  type ActivityWatchOnboardingModelField,
  type ActivityWatchPermissionSnapshot,
  type ActivityWatchOnboardingReviewSettings,
  type ActivityWatchOnboardingStep,
} from '../../shared/onboarding.js';
import {
  createDefaultOnboardingModelConfig,
  createDefaultOnboardingReviewSettings,
  getOnboardingCompletionReadiness,
  getOnboardingModelValidation,
} from '../onboarding.js';

export type OnboardingPageProps = {
  appName?: string;
  currentStep: ActivityWatchOnboardingStep;
  onNextStep?: () => void;
  onPreviousStep?: () => void;
  onRecheckPermissions?: () => void;
  permissionSnapshot?: ActivityWatchPermissionSnapshot;
  modelConfig?: ActivityWatchOnboardingModelConfig;
  reviewSettings?: ActivityWatchOnboardingReviewSettings;
  onModelConfigChange?: (
    field: ActivityWatchOnboardingModelField,
    value: string,
  ) => void;
  onComplete?: () => void;
};

const ONBOARDING_STEP_LABELS: Record<ActivityWatchOnboardingStep, string> = {
  welcome: 'Welcome',
  permissions: 'Permissions',
  model: 'Model Setup',
  review: 'Review',
};

export function OnboardingPage({
  appName = 'Activity Watch',
  currentStep,
  onNextStep,
  onPreviousStep,
  onRecheckPermissions,
  permissionSnapshot = DEFAULT_PERMISSION_SNAPSHOT,
  modelConfig = createDefaultOnboardingModelConfig(),
  reviewSettings = createDefaultOnboardingReviewSettings(),
  onModelConfigChange,
  onComplete,
}: OnboardingPageProps) {
  return (
    <main>
      <header>
        <p>First-run setup</p>
        <h1>Welcome to {appName}</h1>
        <p>
          Review how Activity Watch captures activity, what leaves your device,
          and the defaults you can adjust before enabling the app.
        </p>
      </header>
      <nav aria-label="Onboarding steps">
        <ol>
          {ACTIVITY_WATCH_ONBOARDING_STEPS.map((step) => (
            <li key={step} aria-current={step === currentStep ? 'step' : undefined}>
              {ONBOARDING_STEP_LABELS[step]}
            </li>
          ))}
        </ol>
      </nav>
      {renderOnboardingStep(
        currentStep,
        onNextStep,
        onPreviousStep,
        onRecheckPermissions,
        permissionSnapshot,
        modelConfig,
        reviewSettings,
        onModelConfigChange,
        onComplete,
      )}
    </main>
  );
}

const DEFAULT_PERMISSION_SNAPSHOT: ActivityWatchPermissionSnapshot = {
  screenRecording: 'not-determined',
  notifications: 'not-determined',
};

const PERMISSION_STATUS_LABELS: Record<
  ActivityWatchPermissionSnapshot[keyof ActivityWatchPermissionSnapshot],
  string
> = {
  'not-determined': 'Needs review',
  granted: 'Granted',
  denied: 'Denied',
};

function renderOnboardingStep(
  currentStep: ActivityWatchOnboardingStep,
  onNextStep?: () => void,
  onPreviousStep?: () => void,
  onRecheckPermissions?: () => void,
  permissionSnapshot: ActivityWatchPermissionSnapshot = DEFAULT_PERMISSION_SNAPSHOT,
  modelConfig: ActivityWatchOnboardingModelConfig = createDefaultOnboardingModelConfig(),
  reviewSettings: ActivityWatchOnboardingReviewSettings = createDefaultOnboardingReviewSettings(),
  onModelConfigChange?: (
    field: ActivityWatchOnboardingModelField,
    value: string,
  ) => void,
  onComplete?: () => void,
) {
  switch (currentStep) {
    case 'welcome':
      return (
        <section aria-label="Welcome">
          <h2>Welcome</h2>
          <ul>
            <li>
              <strong>Screenshots</strong>
              <p>
                Activity Watch captures screenshots on a schedule so you can
                review how your day was spent.
              </p>
            </li>
            <li>
              <strong>Cloud Analysis</strong>
              <p>
                Only the model request payload is sent to your configured
                provider when you ask for AI analysis.
              </p>
            </li>
            <li>
              <strong>Local Retention</strong>
              <p>
                Screen captures stay on your Mac and are removed automatically
                after the configured retention window.
              </p>
            </li>
            <li>
              <strong>Excluded Apps</strong>
              <p>
                Sensitive apps can stay out of capture by default and the list
                remains editable later in Settings.
              </p>
            </li>
          </ul>
          <button type="button" onClick={onNextStep}>
            Next
          </button>
        </section>
      );
    case 'permissions':
      return (
        <section aria-label="Permissions">
          <h2>Permissions</h2>
          <p>
            Activity Watch needs macOS permissions before screenshots and
            summaries can run normally.
          </p>
          <ul>
            <li>
              <strong>Screen Recording</strong>
              <p>
                Status:{' '}
                {PERMISSION_STATUS_LABELS[permissionSnapshot.screenRecording]}
              </p>
            </li>
            <li>
              <strong>Notifications</strong>
              <p>
                Status: {PERMISSION_STATUS_LABELS[permissionSnapshot.notifications]}
              </p>
            </li>
          </ul>
          <button type="button" onClick={onRecheckPermissions}>
            Recheck permissions
          </button>
          <button type="button" onClick={onNextStep}>
            Continue to model setup
          </button>
        </section>
      );
    case 'model': {
      const validation = getOnboardingModelValidation(modelConfig);
      const readOnly = onModelConfigChange === undefined;

      return (
        <section aria-label="Model Setup">
          <h2>Model Setup</h2>
          <p>
            Add the OpenAI-compatible endpoint and models Activity Watch should
            use when you request AI summaries.
          </p>
          <label>
            <span>Base URL</span>
            <input
              type="url"
              name="modelBaseUrl"
              value={modelConfig.modelBaseUrl}
              readOnly={readOnly}
              aria-invalid={validation.modelBaseUrl === 'required' || undefined}
              onChange={(event) =>
                onModelConfigChange?.('modelBaseUrl', event.target.value)
              }
            />
            <p>{getValidationMessage('Base URL', validation.modelBaseUrl)}</p>
          </label>
          <label>
            <span>Vision Model</span>
            <input
              type="text"
              name="visionModel"
              value={modelConfig.visionModel}
              readOnly={readOnly}
              aria-invalid={validation.visionModel === 'required' || undefined}
              onChange={(event) =>
                onModelConfigChange?.('visionModel', event.target.value)
              }
            />
            <p>{getValidationMessage('Vision Model', validation.visionModel)}</p>
          </label>
          <label>
            <span>Summary Model</span>
            <input
              type="text"
              name="summaryModel"
              value={modelConfig.summaryModel}
              readOnly={readOnly}
              aria-invalid={validation.summaryModel === 'required' || undefined}
              onChange={(event) =>
                onModelConfigChange?.('summaryModel', event.target.value)
              }
            />
            <p>{getValidationMessage('Summary Model', validation.summaryModel)}</p>
          </label>
          <label>
            <span>API Key</span>
            <input
              type="password"
              name="modelApiKey"
              value={modelConfig.modelApiKey}
              readOnly={readOnly}
              aria-invalid={validation.modelApiKey === 'required' || undefined}
              onChange={(event) =>
                onModelConfigChange?.('modelApiKey', event.target.value)
              }
            />
            <p>{getValidationMessage('API Key', validation.modelApiKey)}</p>
          </label>
          <button type="button" onClick={onPreviousStep}>
            Back
          </button>
          <button type="button" onClick={onNextStep}>
            Continue to review
          </button>
        </section>
      );
    }
    case 'review':
      const completionReadiness = getOnboardingCompletionReadiness(
        permissionSnapshot,
        modelConfig,
      );

      return (
        <section aria-label={ONBOARDING_STEP_LABELS[currentStep]}>
          <h2>{ONBOARDING_STEP_LABELS[currentStep]}</h2>
          <p>
            Confirm the defaults Activity Watch will use for captures,
            summaries, and startup behavior. You can adjust them later in
            Settings.
          </p>
          {completionReadiness.status === 'blocked' ? (
            <div>
              <p>
                Complete the remaining onboarding requirements before finishing
                setup.
              </p>
              {completionReadiness.missingPermissions.length > 0 ? (
                <p>
                  Permissions needed:{' '}
                  {completionReadiness.missingPermissions
                    .map(formatPermissionLabel)
                    .join(', ')}
                </p>
              ) : null}
              {completionReadiness.missingModelFields.length > 0 ? (
                <p>
                  Model setup needed:{' '}
                  {completionReadiness.missingModelFields
                    .map(formatModelFieldLabel)
                    .join(', ')}
                </p>
              ) : null}
            </div>
          ) : null}
          <dl>
            <div>
              <dt>Capture interval</dt>
              <dd>Every {reviewSettings.captureIntervalMinutes} minutes</dd>
            </div>
            <div>
              <dt>Daily summary time</dt>
              <dd>{reviewSettings.summaryGenerateTime}</dd>
            </div>
            <div>
              <dt>Screenshot retention</dt>
              <dd>Keep for {reviewSettings.screenshotRetentionDays} days</dd>
            </div>
            <div>
              <dt>Excluded apps</dt>
              <dd>{formatExcludedApps(reviewSettings.excludedApps)}</dd>
            </div>
            <div>
              <dt>Launch at login</dt>
              <dd>{reviewSettings.launchAtLogin ? 'On' : 'Off'}</dd>
            </div>
          </dl>
          <button type="button" onClick={onPreviousStep}>
            Back
          </button>
          <button
            type="button"
            onClick={onComplete}
            disabled={completionReadiness.status === 'blocked'}
          >
            Complete setup
          </button>
        </section>
      );
  }
}

function getValidationMessage(
  label: string,
  validationState: 'ready' | 'required',
) {
  return validationState === 'required'
    ? `${label} is required.`
    : `${label} looks ready.`;
}

function formatExcludedApps(excludedApps: string[]) {
  return excludedApps.length > 0 ? excludedApps.join(', ') : 'None';
}

function formatPermissionLabel(
  permission: keyof ActivityWatchPermissionSnapshot,
) {
  switch (permission) {
    case 'screenRecording':
      return 'Screen Recording';
    case 'notifications':
      return 'Notifications';
  }
}

function formatModelFieldLabel(field: ActivityWatchOnboardingModelField) {
  switch (field) {
    case 'modelBaseUrl':
      return 'Base URL';
    case 'visionModel':
      return 'Vision Model';
    case 'summaryModel':
      return 'Summary Model';
    case 'modelApiKey':
      return 'API Key';
  }
}
