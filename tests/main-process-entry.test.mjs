import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';

async function loadMainModule() {
  const fileUrl = new URL('../src/main/index.ts', import.meta.url);
  const source = await readFile(fileUrl, 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: fileUrl.pathname,
  });

  return import(`data:text/javascript,${encodeURIComponent(output.outputText)}`);
}

test('main process entry exports the app shell config', async () => {
  const module = await loadMainModule();

  assert.equal(typeof module.buildAppShellConfig, 'function');
  assert.deepEqual(module.buildAppShellConfig(), {
    appName: 'Activity Watch',
  });
});
