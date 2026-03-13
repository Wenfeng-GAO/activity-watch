import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';

describe('README', () => {
  it('documents the current product workflow, first-run onboarding, daily tray usage, and Ralph usage', async () => {
    const readme = await readFile(new URL('../README.md', import.meta.url), 'utf8');

    expect(readme).toMatch(/^# Activity Watch/m);
    expect(readme).toContain('## Current Product Workflow');
    expect(readme).toContain('## First Run');
    expect(readme).toContain('## Daily Menubar Use');
    expect(readme).toContain('## Prototype History');

    expect(readme).toContain('npm install');
    expect(readme).toContain('npm run dev');
    expect(readme).toContain('npm test');
    expect(readme).toContain('npm run typecheck');
    expect(readme).toContain('npm run verify:release-candidate');
    expect(readme).toContain('npm run package:mac:unsigned');
    expect(readme).toContain('dist/mac*/Activity Watch.app');
    expect(readme).toContain('docs/user-guide.md');

    expect(readme).toContain('Screen Recording');
    expect(readme).toContain('Notifications');
    expect(readme).toContain('Accessibility');

    expect(readme).toContain('OpenAI-compatible');
    expect(readme).toContain('model_base_url');
    expect(readme).toContain('vision_model');
    expect(readme).toContain('summary_model');
    expect(readme).toContain('model_api_key');
    expect(readme).toContain('Keychain');
    expect(readme).toContain('Capture Now');
    expect(readme).toContain('Generate Summary Now');
    expect(readme).toContain("Delete Today's Data");
    expect(readme).toContain('Open Summaries Folder');
    expect(readme).toContain('Open Data Directory');
    expect(readme).toContain('Resume');
    expect(readme).toContain('prototype');
    expect(readme).toContain('productized workflow');

    expect(readme).toContain('scripts/ralph/ralph.sh');
    expect(readme).toContain('--tool codex');
    expect(readme).toContain('max_iterations');
    expect(readme).toContain('release candidate');
  });
});
