import type { MenuItemConstructorOptions } from 'electron';

import { mapTrayMenuToElectronMenuTemplate } from './electron-menu.js';
import type { ActivityWatchRuntimeState } from './runtime-state.js';
import {
  createTrayMenuModel as createDefaultTrayMenuModel,
  type CreateTrayMenuModelOptions,
  type TrayActionHandlers,
  type TrayMenuItem,
} from './tray.js';

export type ActivityWatchTraySnapshot = {
  runtimeState: ActivityWatchRuntimeState;
  nextCaptureLabel: string;
  todaySampleCount: number;
  todayAnalyzedCount: number;
  handlers?: Partial<TrayActionHandlers>;
};

export type ActivityWatchTrayStateLabelFormatter = (
  runtimeState: ActivityWatchRuntimeState,
) => string;

export interface ActivityWatchTrayContextMenuTarget {
  setContextMenu(menu: unknown): void;
}

export interface ActivityWatchTrayRefresherDependencies {
  nativeTray: {
    getTray: () => ActivityWatchTrayContextMenuTarget | undefined;
  };
  formatStateLabel: ActivityWatchTrayStateLabelFormatter;
  createTrayMenuModel?: (
    options: CreateTrayMenuModelOptions,
  ) => readonly TrayMenuItem[];
  mapTrayMenuToTemplate?: (
    items: readonly TrayMenuItem[],
  ) => MenuItemConstructorOptions[];
  buildContextMenu: (template: MenuItemConstructorOptions[]) => unknown;
}

export type ActivityWatchTrayRefreshHelper = (
  snapshot: ActivityWatchTraySnapshot,
) => boolean;

export function createTrayRefreshHelper(
  dependencies: ActivityWatchTrayRefresherDependencies,
): ActivityWatchTrayRefreshHelper {
  const createTrayMenuModel =
    dependencies.createTrayMenuModel ?? createDefaultTrayMenuModel;
  const mapTrayMenuToTemplate =
    dependencies.mapTrayMenuToTemplate ?? mapTrayMenuToElectronMenuTemplate;

  return (snapshot) => {
    const tray = dependencies.nativeTray.getTray();

    if (!tray) {
      return false;
    }

    const menuModel = createTrayMenuModel({
      stateLabel: dependencies.formatStateLabel(snapshot.runtimeState),
      nextCaptureLabel: snapshot.nextCaptureLabel,
      todaySampleCount: snapshot.todaySampleCount,
      todayAnalyzedCount: snapshot.todayAnalyzedCount,
      handlers: snapshot.handlers,
    });
    const template = mapTrayMenuToTemplate(menuModel);
    const contextMenu = dependencies.buildContextMenu(template);

    tray.setContextMenu(contextMenu);

    return true;
  };
}
