import type { MenuItemConstructorOptions } from 'electron';

import type { TrayMenuItem } from './tray.js';

export function mapTrayMenuToElectronMenuTemplate(
  items: readonly TrayMenuItem[],
): MenuItemConstructorOptions[] {
  return items.map((item) => {
    switch (item.kind) {
      case 'label':
        return {
          id: item.id,
          label: item.label,
          enabled: false,
          type: 'normal',
        };
      case 'separator':
        return {
          id: item.id,
          type: 'separator',
        };
      case 'action':
        return {
          id: item.id,
          label: item.label,
          type: 'normal',
          click: () => item.onSelect(),
        };
      case 'submenu':
        return {
          id: item.id,
          label: item.label,
          type: 'submenu',
          submenu: mapTrayMenuToElectronMenuTemplate(item.items),
        };
    }
  });
}
