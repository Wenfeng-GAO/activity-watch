import { describe, expect, it, vi } from 'vitest';

import {
  ACTIVITY_WATCH_KEYCHAIN_SERVICE,
  ACTIVITY_WATCH_MODEL_API_KEY_ACCOUNT,
  createKeychainModelApiKeyReader,
} from '../../../src/main/keychain-model-api-key.js';

describe('Keychain model API key reader', () => {
  it('reads the stored model API key from the default Keychain entry', async () => {
    const readPassword = vi.fn(async () => 'sk-live-123');
    const reader = createKeychainModelApiKeyReader({
      readPassword,
    });

    await expect(reader.read()).resolves.toEqual({
      status: 'found',
      apiKey: 'sk-live-123',
    });
    expect(readPassword).toHaveBeenCalledWith(
      ACTIVITY_WATCH_KEYCHAIN_SERVICE,
      ACTIVITY_WATCH_MODEL_API_KEY_ACCOUNT,
    );
  });

  it('returns an explicit missing state when the Keychain entry is empty', async () => {
    const emptyReader = createKeychainModelApiKeyReader({
      readPassword: vi.fn(async () => ''),
    });
    const blankReader = createKeychainModelApiKeyReader({
      readPassword: vi.fn(async () => '   '),
    });
    const nullReader = createKeychainModelApiKeyReader({
      readPassword: vi.fn(async () => null),
    });

    await expect(emptyReader.read()).resolves.toEqual({ status: 'missing' });
    await expect(blankReader.read()).resolves.toEqual({ status: 'missing' });
    await expect(nullReader.read()).resolves.toEqual({ status: 'missing' });
  });
});
