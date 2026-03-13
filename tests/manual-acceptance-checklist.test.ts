import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';

describe('manual acceptance checklist', () => {
  it('documents concrete manual verification steps for first run, tray, permissions, capture, analysis, summary, cleanup, and launch at login', async () => {
    const guide = await readFile(
      new URL('../docs/user-guide.md', import.meta.url),
      'utf8',
    );

    expect(guide).toContain('## Manual Acceptance Checklist');
    expect(guide).toContain('### 1. First Run And Onboarding');
    expect(guide).toContain('### 2. Tray Presence And Runtime Status');
    expect(guide).toContain('### 3. Permissions Recovery');
    expect(guide).toContain('### 4. Manual Capture');
    expect(guide).toContain('### 5. Activity Analysis Output');
    expect(guide).toContain('### 6. Daily Summary Generation');
    expect(guide).toContain('### 7. Delete Today');
    expect(guide).toContain('### 8. Launch At Login');

    expect(guide).toContain('npm run dev');
    expect(guide).toContain('dist/mac*/Activity Watch.app');
    expect(guide).toContain('Welcome');
    expect(guide).toContain('Permissions');
    expect(guide).toContain('Model Setup');
    expect(guide).toContain('Review');
    expect(guide).toContain('System Settings');
    expect(guide).toContain('Screen Recording');
    expect(guide).toContain('Notifications');
    expect(guide).toContain('Capture Now');
    expect(guide).toContain('Generate Summary Now');
    expect(guide).toContain('Open Data Directory');
    expect(guide).toContain('Open Summaries Folder');
    expect(guide).toContain("Delete Today's Data");
    expect(guide).toContain('Launch at Login');
    expect(guide).toContain('<appDataDir>/screenshots');
    expect(guide).toContain('<appDataDir>/summaries');
    expect(guide).toContain('<appDataDir>/logs/activity-watch.log');
  });
});
