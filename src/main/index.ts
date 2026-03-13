export {
  createActivityWatchAppBootstrap,
  type ActivityWatchAppBootstrap,
  type ActivityWatchAppBootstrapDependencies,
  type ActivityWatchBootstrapScheduler,
  type ActivityWatchAppDependencyContainer,
  type ActivityWatchAppRuntime,
  type ActivityWatchAppStartupAborted,
  type ActivityWatchBootstrapParticipant,
  type ActivityWatchExistingAppSurface,
  type ActivityWatchLifecycleHook,
  type ActivityWatchSecondInstanceHandler,
  type ActivityWatchSingleInstanceLock,
  type ActivityWatchWindowClosePolicy,
} from './bootstrap.js';
export {
  createActivityWatchDependencyContainer,
  type CreateActivityWatchDependencyContainerOptions,
} from './dependencies.js';
export {
  createElectronSingleInstanceLock,
  type ElectronSingleInstanceLockDependencies,
} from './single-instance.js';
export {
  createElectronSecondInstanceHandler,
  type ElectronSecondInstanceDependencies,
} from './second-instance.js';
export {
  createElectronWindowClosePolicy,
  type ElectronWindowClosePolicyDependencies,
} from './window-close-policy.js';
export {
  mapTrayMenuToElectronMenuTemplate,
} from './electron-menu.js';
export {
  createElectronTrayParticipant,
  type ActivityWatchNativeTrayParticipant,
  type ElectronTrayDependencies,
  type ElectronTrayInstance,
} from './electron-tray.js';
export {
  createTrayRefreshHelper,
  type ActivityWatchTrayContextMenuTarget,
  type ActivityWatchTrayRefreshHelper,
  type ActivityWatchTrayRefresherDependencies,
  type ActivityWatchTraySnapshot,
  type ActivityWatchTrayStateLabelFormatter,
} from './tray-refresh.js';
export {
  createRuntimeStateTrayRefreshParticipant,
  formatActivityWatchTrayStateLabel,
  type ActivityWatchTrayLiveSnapshot,
  type ActivityWatchTrayRuntimeStateParticipant,
  type ActivityWatchTrayRuntimeStateParticipantDependencies,
} from './tray-runtime-state.js';
export {
  ACTIVITY_WATCH_MODEL_CONFIG_KEYS,
  ACTIVITY_WATCH_RUNTIME_DEGRADED_REASONS,
  ACTIVITY_WATCH_RUNTIME_PERMISSIONS,
  ACTIVITY_WATCH_RUNTIME_STATE_KINDS,
  type ActivityWatchDegradedState,
  type ActivityWatchModelConfigKey,
  type ActivityWatchNeedsModelConfigState,
  type ActivityWatchNeedsPermissionState,
  type ActivityWatchOnboardingState,
  type ActivityWatchPausedState,
  type ActivityWatchRunningState,
  type ActivityWatchRuntimeDegradedReason,
  type ActivityWatchRuntimePermission,
  type ActivityWatchRuntimeState,
  type ActivityWatchRuntimeStateKind,
} from './runtime-state.js';
export {
  createActivityWatchRuntimeStateController,
  type ActivityWatchRuntimeStateController,
  type ActivityWatchRuntimeStateSubscriber,
} from './runtime-state-controller.js';
export {
  createReusableSettingsWindowController,
  createSettingsWindowFactory,
  type ActivityWatchSettingsWindow,
  type ActivityWatchSettingsWindowFactory,
  type ActivityWatchSettingsWindowReuseController,
  type ActivityWatchWindowRouteTarget,
  type SettingsWindowFactoryDependencies,
  type SettingsWindowReuseControllerDependencies,
} from './settings-window.js';
export {
  createOnboardingWindowFactory,
  createReusableOnboardingWindowController,
  type ActivityWatchOnboardingWindow,
  type ActivityWatchOnboardingWindowFactory,
  type ActivityWatchOnboardingWindowReuseController,
  type OnboardingWindowReuseControllerDependencies,
  type OnboardingWindowFactoryDependencies,
} from './onboarding-window.js';
export {
  ACTIVITY_WATCH_KEYCHAIN_SERVICE,
  ACTIVITY_WATCH_MODEL_API_KEY_ACCOUNT,
  createKeychainModelApiKeyDeleter,
  createKeychainModelApiKeyReader,
  createKeychainModelApiKeyWriter,
  type ActivityWatchKeychainDeletePassword,
  type ActivityWatchKeychainReadPassword,
  type ActivityWatchKeychainWritePassword,
  type ActivityWatchModelApiKeyDeleteResult,
  type ActivityWatchModelApiKeyReadResult,
  type ActivityWatchModelApiKeyWriteResult,
  type KeychainModelApiKeyDeleter,
  type KeychainModelApiKeyDeleterDependencies,
  type KeychainModelApiKeyReader,
  type KeychainModelApiKeyReaderDependencies,
  type KeychainModelApiKeyWriter,
  type KeychainModelApiKeyWriterDependencies,
} from './keychain-model-api-key.js';
export {
  createActivityWatchSettingsService,
  type ActivityWatchSettingsSaveInput,
  type ActivityWatchSettingsService,
  type ActivityWatchSettingsServiceDependencies,
} from './settings-service.js';
export {
  createActivityWatchModelConnectionTestService,
  type ActivityWatchModelConnectionTestService,
  type ActivityWatchModelConnectionTestServiceDependencies,
} from './model-connection-service.js';
export {
  ActivityWatchCapturePipelineError,
  createMacOsCapturePipeline,
  createCapturedCaptureResult,
  createSkippedCaptureResult,
  persistCaptureResult,
  runManualCapturePipeline,
  runScheduledCapturePipeline,
  shouldSkipCapture,
  type ActivityWatchCapturePipeline,
  type ActivityWatchCapturePipelineInput,
  type ActivityWatchCapturePipelineResult,
  type ActivityWatchCaptureSource,
  type CaptureScreenshotWriter,
  type CaptureDecision,
  type CaptureSkipReason,
  type CreateMacOsCapturePipelineDependencies,
  type CreateCapturedCaptureResultDependencies,
  type CreateCapturedCaptureResultInput,
  type CreateSkippedCaptureResultDependencies,
  type CreateSkippedCaptureResultInput,
  type FrontmostAppCollector,
  type PersistedCaptureResult,
  type PersistedCapturedResult,
  type PersistedSkippedResult,
  type RunCapturePipelineDependencies,
  type WindowTitleCollector,
} from './capture.js';
export {
  executeSampleAnalysis,
  type ExecuteSampleAnalysisDependencies,
  type ExecuteSampleAnalysisFailureResult,
  type ExecuteSampleAnalysisResult,
  type ExecuteSampleAnalysisSuccessResult,
  type SampleAnalysisWorkItem,
} from './analysis-executor.js';
export {
  ACTIVITY_WATCH_ANALYSIS_MAX_RETRY_ATTEMPTS,
  ACTIVITY_WATCH_ANALYSIS_RETRY_BACKOFF_MS,
  evaluateAnalysisRetryPolicy,
  type ActivityWatchAnalysisRetryPolicyResult,
  type EvaluateAnalysisRetryPolicyInput,
} from './analysis-retry-policy.js';
export {
  ACTIVITY_WATCH_ANALYSIS_BACKLOG_DEGRADED_THRESHOLD,
  ACTIVITY_WATCH_ANALYSIS_FAILURE_DEGRADED_THRESHOLD,
  resolveAnalysisRuntimeState,
  syncAnalysisRuntimeState,
  type ActivityWatchAnalysisHealthSnapshot,
  type ResolveAnalysisRuntimeStateInput,
  type SyncAnalysisRuntimeStateDependencies,
  type SyncAnalysisRuntimeStateResult,
} from './analysis-runtime-state.js';
export {
  persistAnalyzedActivity,
  type PersistAnalyzedActivityDependencies,
} from './activity-persistence.js';
export {
  createAnalysisQueueLoop,
  type ActivityWatchAnalysisQueueHandle,
  type ActivityWatchAnalysisQueueIntervalStarter,
  type ActivityWatchAnalysisQueueLoop,
  processPendingAnalyses,
  type AnalysisQueueDependencies,
  type AnalysisQueueLoopDependencies,
  type BuildScreenshotAnalysisProviderInput,
  type ProcessPendingAnalysesResult,
} from './analysis-queue.js';
export {
  createActivityWatchManualCaptureAction,
  type ActivityWatchManualCaptureAction,
  type ActivityWatchManualCaptureActionDependencies,
} from './manual-capture.js';
export {
  buildScreenshotAnalysisProviderInput,
  type BuildScreenshotAnalysisProviderInputDependencies,
  type ScreenshotAnalysisInputReadFile,
} from './provider-input.js';
export {
  MACOS_SCREENSHOT_COMMAND,
  MacOsScreenshotError,
  captureMacOsScreenshot,
  createScreenshotSha256,
  writeTimestampedScreenshotFile,
  type ScreenshotCommandRunner,
  type ScreenshotFileSystem,
  type WriteTimestampedScreenshotFileInput,
} from './screenshot.js';
export {
  isExcludedApp,
  type IsExcludedAppInput,
} from './excluded-app-matcher.js';
export {
  createSettingsIpcParticipant,
  type SettingsIpcDependencies,
} from './settings-ipc.js';
export {
  createRuntimeActionsIpcParticipant,
  type ActivityWatchRuntimeActions,
  type RuntimeActionsIpcDependencies,
} from './runtime-actions-ipc.js';
export {
  createActivityWatchSummaryWriterService,
  type ActivityWatchSummaryWriterService,
  type ActivityWatchSummaryWriterServiceDependencies,
  type SummaryFileWriter,
  type WriteDailySummaryInput,
  type WriteDailySummaryResult,
} from './summary-writer.js';
export {
  createActivityWatchManualSummaryAction,
  type ActivityWatchManualSummaryAction,
  type ActivityWatchManualSummaryActionDependencies,
} from './manual-summary.js';
export {
  createDeleteTodayDataAction,
  type ActivityWatchDeleteTodayDataAction,
  type ActivityWatchDeleteTodayDataActionDependencies,
  type DeleteTodayDataFileRemover,
  type DeleteTodayDataResult,
} from './delete-today-data.js';
export {
  createOpenSummariesFolderAction,
  type ActivityWatchOpenSummariesFolderAction,
  type ActivityWatchOpenSummariesFolderActionDependencies,
  type OpenSummariesFolderPathOpener,
  type OpenSummariesFolderResult,
} from './open-summaries-folder.js';
export {
  createOpenDataDirectoryAction,
  type ActivityWatchOpenDataDirectoryAction,
  type ActivityWatchOpenDataDirectoryActionDependencies,
  type OpenDataDirectoryPathOpener,
  type OpenDataDirectoryResult,
} from './open-data-directory.js';
export {
  ACTIVITY_WATCH_E2E_FIXTURE_ENV_VAR,
  createActivityWatchFixtureProvider,
  loadActivityWatchE2eFixture,
  seedActivityWatchE2eFixture,
  type ActivityWatchE2eFixture,
  type ActivityWatchE2eFixtureCapturedSample,
  type ActivityWatchE2eFixtureProviderResponse,
  type ActivityWatchE2eFixtureSample,
  type ActivityWatchE2eFixtureSkippedSample,
  type ActivityWatchE2eFixtureSummary,
  type SeedActivityWatchE2eFixtureDependencies,
} from './e2e-fixture.js';
export {
  runScreenshotCleanup,
  shouldDeleteScreenshot,
  type DeleteScreenshotFile,
  type ScreenshotCleanupDependencies,
  type ScreenshotCleanupResult,
} from './cleanup.js';
export {
  computeNextSummaryAt,
  createScheduledSummaryStarter,
  type ActivityWatchScheduledSummaryWriter,
  type ActivityWatchScheduleTimeoutStarter,
  type ScheduledSummaryStarterDependencies,
} from './summary-schedule.js';
export {
  createActivityWatchPermissionChecker,
  createActivityWatchNotificationPermissionRequester,
  createActivityWatchPermissionReadinessEvaluator,
  getMissingRuntimePermissionsFromSnapshot,
  type ActivityWatchNotificationPermissionRequester,
  type ActivityWatchNotificationPermissionRequesterDependencies,
  type ActivityWatchPermissionChecker,
  type ActivityWatchPermissionCheckerDependencies,
  type ActivityWatchPermissionReadiness,
  type ActivityWatchPermissionReadinessEvaluator,
  type ActivityWatchPermissionReadinessEvaluatorDependencies,
} from './permissions.js';
export {
  createActivityWatchOnboardingCompletionAction,
  type ActivityWatchOnboardingCompletionAction,
  type ActivityWatchOnboardingCompletionActionDependencies,
} from './onboarding-completion.js';
export {
  createOnboardingIpcParticipant,
  type OnboardingIpcDependencies,
} from './onboarding-ipc.js';
export {
  computeNextCaptureAt,
  createScheduledCaptureStarter,
  createSchedulerLifecycleController,
  runScheduledCaptureWork,
  type ActivityWatchScheduleIntervalStarter,
  type ActivityWatchScheduledCaptureResult,
  type ActivityWatchScheduledCaptureWork,
  type ActivityWatchSchedulerHandle,
  type ActivityWatchSchedulerLifecycleController,
  type ActivityWatchSchedulerStarter,
  type RunScheduledCaptureWorkDependencies,
  type ScheduledCaptureStarterDependencies,
  type SchedulerLifecycleControllerDependencies,
} from './scheduler.js';
