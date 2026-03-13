import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';

describe('README', () => {
  it('documents local setup, packaging, permissions, model config, and Ralph usage', async () => {
    const readme = await readFile(new URL('../README.md', import.meta.url), 'utf8');

    expect(readme).toMatch(/^# Activity Watch/m);
    expect(readme).toContain('npm install');
    expect(readme).toContain('npm run dev');
    expect(readme).toContain('npm test');
    expect(readme).toContain('npm run typecheck');
    expect(readme).toContain('npm run package:mac:unsigned');
    expect(readme).toContain('dist/');
    expect(readme).toContain('Activity Watch.app');

    expect(readme).toContain('Screen Recording');
    expect(readme).toContain('Accessibility');

    expect(readme).toContain('OpenAI-compatible');
    expect(readme).toContain('model_base_url');
    expect(readme).toContain('vision_model');
    expect(readme).toContain('summary_model');
    expect(readme).toContain('model_api_key');
    expect(readme).toContain('Keychain');

    expect(readme).toContain('scripts/ralph/ralph.sh');
    expect(readme).toContain('--tool codex');
    expect(readme).toContain('max_iterations');
  });
});
