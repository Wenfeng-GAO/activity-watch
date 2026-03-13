export type IsExcludedAppInput = {
  frontmostApp: string | null;
  excludedApps: string[];
};

export function isExcludedApp(input: IsExcludedAppInput): boolean {
  if (input.frontmostApp === null) {
    return false;
  }

  const frontmostApp = input.frontmostApp.toLocaleLowerCase();

  return input.excludedApps.some(
    (excludedApp) => excludedApp.toLocaleLowerCase() === frontmostApp,
  );
}
