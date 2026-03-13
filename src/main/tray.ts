export type TrayActionId =
  | 'action.captureNow'
  | 'action.generateSummary'
  | 'action.deleteTodayData'
  | 'action.openSummariesFolder'
  | 'action.openDataDirectory'
  | 'pause.30Minutes'
  | 'pause.1Hour'
  | 'pause.untilEndOfDay'
  | 'action.resume'
  | 'action.quit';

export type TrayLabelItem = {
  kind: 'label';
  id: 'status.state' | 'status.nextCapture' | 'status.totals';
  label: string;
};

export type TraySeparatorItem = {
  kind: 'separator';
  id: 'separator.status';
};

export type TrayActionItem = {
  kind: 'action';
  id: TrayActionId;
  label: string;
  onSelect: () => void;
};

export type TraySubmenuItem = {
  kind: 'submenu';
  id: 'action.pause';
  label: string;
  items: TrayActionItem[];
};

export type TrayMenuItem =
  | TrayLabelItem
  | TraySeparatorItem
  | TrayActionItem
  | TraySubmenuItem;

export type TrayActionHandlers = {
  captureNow: () => void;
  generateSummary: () => void;
  deleteTodayData: () => void;
  openSummariesFolder: () => void;
  openDataDirectory: () => void;
  pause30Minutes: () => void;
  pause1Hour: () => void;
  pauseUntilEndOfDay: () => void;
  resume: () => void;
  quit: () => void;
};

export type CreateTrayMenuModelOptions = {
  stateLabel: string;
  nextCaptureLabel: string;
  todaySampleCount: number;
  todayAnalyzedCount: number;
  handlers?: Partial<TrayActionHandlers>;
};

const noop = () => {};

export function createTrayActionHandlers(
  overrides: Partial<TrayActionHandlers> = {},
): TrayActionHandlers {
  return {
    captureNow: overrides.captureNow ?? noop,
    generateSummary: overrides.generateSummary ?? noop,
    deleteTodayData: overrides.deleteTodayData ?? noop,
    openSummariesFolder: overrides.openSummariesFolder ?? noop,
    openDataDirectory: overrides.openDataDirectory ?? noop,
    pause30Minutes: overrides.pause30Minutes ?? noop,
    pause1Hour: overrides.pause1Hour ?? noop,
    pauseUntilEndOfDay: overrides.pauseUntilEndOfDay ?? noop,
    resume: overrides.resume ?? noop,
    quit: overrides.quit ?? noop,
  };
}

export function createTrayMenuModel(
  options: CreateTrayMenuModelOptions,
): TrayMenuItem[] {
  const handlers = createTrayActionHandlers(options.handlers);

  return [
    {
      kind: 'label',
      id: 'status.state',
      label: options.stateLabel,
    },
    {
      kind: 'label',
      id: 'status.nextCapture',
      label: options.nextCaptureLabel,
    },
    {
      kind: 'label',
      id: 'status.totals',
      label: `Today's samples: ${options.todaySampleCount} | analyzed: ${options.todayAnalyzedCount}`,
    },
    {
      kind: 'separator',
      id: 'separator.status',
    },
    {
      kind: 'action',
      id: 'action.captureNow',
      label: 'Capture Now',
      onSelect: handlers.captureNow,
    },
    {
      kind: 'action',
      id: 'action.generateSummary',
      label: 'Generate Summary Now',
      onSelect: handlers.generateSummary,
    },
    {
      kind: 'action',
      id: 'action.deleteTodayData',
      label: "Delete Today's Data",
      onSelect: handlers.deleteTodayData,
    },
    {
      kind: 'action',
      id: 'action.openSummariesFolder',
      label: 'Open Summaries Folder',
      onSelect: handlers.openSummariesFolder,
    },
    {
      kind: 'action',
      id: 'action.openDataDirectory',
      label: 'Open Data Directory',
      onSelect: handlers.openDataDirectory,
    },
    {
      kind: 'submenu',
      id: 'action.pause',
      label: 'Pause',
      items: [
        {
          kind: 'action',
          id: 'pause.30Minutes',
          label: 'For 30 Minutes',
          onSelect: handlers.pause30Minutes,
        },
        {
          kind: 'action',
          id: 'pause.1Hour',
          label: 'For 1 Hour',
          onSelect: handlers.pause1Hour,
        },
        {
          kind: 'action',
          id: 'pause.untilEndOfDay',
          label: 'Until End of Day',
          onSelect: handlers.pauseUntilEndOfDay,
        },
      ],
    },
    {
      kind: 'action',
      id: 'action.resume',
      label: 'Resume',
      onSelect: handlers.resume,
    },
    {
      kind: 'action',
      id: 'action.quit',
      label: 'Quit Activity Watch',
      onSelect: handlers.quit,
    },
  ];
}
