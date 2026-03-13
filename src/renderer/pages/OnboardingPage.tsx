import {
  ACTIVITY_WATCH_ONBOARDING_STEPS,
  type ActivityWatchOnboardingStep,
} from '../../shared/onboarding.js';

export type OnboardingPageProps = {
  appName?: string;
  currentStep: ActivityWatchOnboardingStep;
  onNextStep?: () => void;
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
      {renderOnboardingStep(currentStep, onNextStep)}
    </main>
  );
}

function renderOnboardingStep(
  currentStep: ActivityWatchOnboardingStep,
  onNextStep?: () => void,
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
    case 'model':
    case 'review':
      return (
        <section aria-label={ONBOARDING_STEP_LABELS[currentStep]}>
          <h2>{ONBOARDING_STEP_LABELS[currentStep]}</h2>
          <p>This step will be implemented in a later onboarding story.</p>
        </section>
      );
  }
}
