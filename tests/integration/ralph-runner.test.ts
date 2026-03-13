import { afterEach, describe, expect, it } from 'vitest';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const RALPH_SCRIPT = resolve(TEST_DIR, '../../scripts/ralph/ralph.sh');
const tempDirs: string[] = [];

describe('ralph runner', () => {
  afterEach(() => {
    for (const dir of tempDirs.splice(0)) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('prints the current story before starting an iteration', () => {
    const fixture = createRalphFixture({
      codexScript: `
#!/bin/sh
printf 'fake codex output\\n'
`,
    });

    const result = runRalph(fixture, {
      maxIterations: 1,
    });

    expect(result.stdout).toContain('Current story: US-001 First story');
    expect(result.stdout).toContain('Remaining stories before run: 2');
  });

  it('retries the same story after an iteration timeout', () => {
    const fixture = createRalphFixture({
      codexScript: `
#!/bin/sh
attempt_file="$TEST_TMP/attempt.txt"
attempt="$(cat "$attempt_file" 2>/dev/null || echo 0)"
attempt=$((attempt + 1))
printf '%s' "$attempt" > "$attempt_file"

if [ "$attempt" -eq 1 ]; then
  printf 'partial output before timeout\n'
  sleep 2
  exit 0
fi

python3 - <<'PY'
import json
import os
from pathlib import Path
path = Path(os.environ["TEST_PRD_FILE"])
data = json.loads(path.read_text())
data["userStories"][0]["passes"] = True
path.write_text(json.dumps(data, indent=2) + "\\n")
PY

printf '<promise>COMPLETE</promise>\\n'
`,
      storyCount: 1,
    });

    const result = runRalph(fixture, {
      env: {
        ITERATION_TIMEOUT_SECONDS: '1',
        ITERATION_MAX_RETRIES: '2',
      },
      maxIterations: 1,
    });

    expect(result.status).toBe(0);
    expect(readFileSync(join(fixture.tempDir, 'attempt.txt'), 'utf8')).toBe('2');
    expect(result.stdout).toContain('timed out');
    expect(result.stdout).toContain('Retrying story US-001');
    expect(result.stdout).toContain('partial output before timeout');
    expect(readFileSync(join(fixture.tempDir, 'run-logs/iteration-001.log'), 'utf8')).toContain('Timed out: 1');
    expect(readFileSync(join(fixture.tempDir, 'run-logs/iteration-001.log'), 'utf8')).toContain(
      'partial output before timeout',
    );

    const prd = JSON.parse(readFileSync(fixture.prdFile, 'utf8')) as {
      userStories: Array<{ passes: boolean }>;
    };
    expect(prd.userStories[0]?.passes).toBe(true);
  });
});

type RalphFixture = {
  tempDir: string;
  prdFile: string;
};

function createRalphFixture(options: { codexScript: string; storyCount?: number }): RalphFixture {
  const tempDir = mkdtempSync(join(tmpdir(), 'ralph-runner-'));
  tempDirs.push(tempDir);

  const codexBin = join(tempDir, 'codex');
  writeFileSync(codexBin, options.codexScript.trimStart());
  chmodSync(codexBin, 0o755);

  writeFileSync(join(tempDir, 'CODEX.md'), '# Test prompt\n');
  writeFileSync(
    join(tempDir, 'prd.json'),
    JSON.stringify(
      {
        project: 'TestProject',
        branchName: 'ralph/test-project',
        description: 'Test runner behavior',
        userStories: Array.from({ length: options.storyCount ?? 2 }, (_, index) => ({
          id: `US-${String(index + 1).padStart(3, '0')}`,
          title: index === 0 ? 'First story' : `Story ${index + 1}`,
          description: `第${index + 1}条`,
          acceptanceCriteria: ['Typecheck passes'],
          priority: index + 1,
          passes: false,
          notes: '',
        })),
      },
      null,
      2,
    ) + '\n',
  );
  writeFileSync(join(tempDir, 'progress.txt'), '# Ralph Progress Log\nStarted: test\n---\n');

  writeFileSync(
    join(tempDir, 'run.sh'),
    readFileSync(RALPH_SCRIPT, 'utf8').replace(
      'SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"',
      `SCRIPT_DIR="${tempDir}"`,
    ),
  );
  chmodSync(join(tempDir, 'run.sh'), 0o755);

  return {
    tempDir,
    prdFile: join(tempDir, 'prd.json'),
  };
}

function runRalph(
  fixture: RalphFixture,
  options: {
    env?: Record<string, string>;
    maxIterations: number;
  },
) {
  return spawnSync('bash', [join(fixture.tempDir, 'run.sh'), String(options.maxIterations)], {
    cwd: fixture.tempDir,
    encoding: 'utf8',
    env: {
      ...process.env,
      CODEX_BIN: join(fixture.tempDir, 'codex'),
      SLEEP_SECONDS: '0',
      TEST_PRD_FILE: fixture.prdFile,
      TEST_TMP: fixture.tempDir,
      ...options.env,
    },
  });
}
