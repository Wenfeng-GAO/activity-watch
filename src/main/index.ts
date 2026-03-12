export type AppShellConfig = {
  appName: string;
};

export function buildAppShellConfig(): AppShellConfig {
  return {
    appName: 'Activity Watch',
  };
}
