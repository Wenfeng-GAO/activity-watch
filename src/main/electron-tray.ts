import type { NativeImage } from 'electron';

import type { ActivityWatchBootstrapParticipant } from './bootstrap.js';

export interface ElectronTrayInstance {
  destroy(): void;
  setContextMenu(menu: unknown): void;
  setToolTip(toolTip: string): void;
}

export interface ElectronTrayDependencies {
  createTray: (icon: NativeImage | string) => ElectronTrayInstance;
  icon: NativeImage | string;
  tooltip?: string;
}

export type ActivityWatchNativeTrayParticipant = ActivityWatchBootstrapParticipant & {
  getTray: () => ElectronTrayInstance | undefined;
};

const DEFAULT_TRAY_TOOLTIP = 'Activity Watch';

export function createElectronTrayParticipant(
  dependencies: ElectronTrayDependencies,
): ActivityWatchNativeTrayParticipant {
  let tray: ElectronTrayInstance | undefined;

  return {
    start() {
      if (tray) {
        return;
      }

      tray = dependencies.createTray(dependencies.icon);
      tray.setToolTip(dependencies.tooltip ?? DEFAULT_TRAY_TOOLTIP);
    },
    stop() {
      tray?.destroy();
      tray = undefined;
    },
    getTray() {
      return tray;
    },
  };
}
