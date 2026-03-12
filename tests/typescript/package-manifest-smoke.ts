const lifecycleScripts = ['dev', 'build', 'preview', 'typecheck', 'test'] as const;

function describeScriptCount(scripts: readonly string[]): string {
  return `${scripts.length} scripts configured`;
}

describeScriptCount(lifecycleScripts);
