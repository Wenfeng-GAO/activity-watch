import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';

describe('end-user guide', () => {
  it('documents install, first run, permissions, model config, tray actions, retention, cleanup, and troubleshooting with real repo commands and paths', async () => {
    const guide = await readFile(
      new URL('../docs/user-guide.md', import.meta.url),
      'utf8',
    );

    expect(guide).toMatch(/^# Activity Watch User Guide/m);

    expect(guide).toContain('Install');
    expect(guide).toContain('First Run');
    expect(guide).toContain('Permissions');
    expect(guide).toContain('Model Configuration');
    expect(guide).toContain('Tray Actions');
    expect(guide).toContain('Retention and Cleanup');
    expect(guide).toContain('Troubleshooting');

    expect(guide).toContain('npm install');
    expect(guide).toContain('npm run dev');
    expect(guide).toContain('npm run package:mac:unsigned');
    expect(guide).toContain('npm run typecheck');
    expect(guide).toContain('npm test');
    expect(guide).toContain('npm run verify:release-candidate');
    expect(guide).toContain('dist/mac*/Activity Watch.app');

    expect(guide).toContain('Screen Recording');
    expect(guide).toContain('Notifications');
    expect(guide).toContain('model_api_key');
    expect(guide).toContain('Keychain');

    expect(guide).toContain('Capture Now');
    expect(guide).toContain('Generate Summary Now');
    expect(guide).toContain("Delete Today's Data");
    expect(guide).toContain('Open Summaries Folder');
    expect(guide).toContain('Open Data Directory');
    expect(guide).toContain('Resume');

    expect(guide).toContain('<appDataDir>/screenshots');
    expect(guide).toContain('<appDataDir>/summaries');
    expect(guide).toContain('<appDataDir>/logs');
    expect(guide).toContain('release candidate');
  });
});
