import { describe, expect, it, vi } from 'vitest';

import {
  ACTIVITY_WATCH_KEYCHAIN_SERVICE,
  ACTIVITY_WATCH_MODEL_API_KEY_ACCOUNT,
  createKeychainModelApiKeyDeleter,
  createKeychainModelApiKeyWriter,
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

describe('Keychain model API key writer', () => {
  it('writes the model API key to the default Keychain entry', async () => {
    const writePassword = vi.fn(async () => {});
    const writer = createKeychainModelApiKeyWriter({
      writePassword,
    });

    await expect(writer.write('sk-live-123')).resolves.toEqual({
      status: 'saved',
    });
    expect(writePassword).toHaveBeenCalledWith(
      ACTIVITY_WATCH_KEYCHAIN_SERVICE,
      ACTIVITY_WATCH_MODEL_API_KEY_ACCOUNT,
      'sk-live-123',
    );
  });

  it('returns an actionable failure message when Keychain persistence fails', async () => {
    const writer = createKeychainModelApiKeyWriter({
      writePassword: vi.fn(async () => {
        throw new Error('User interaction is not allowed.');
      }),
    });

    await expect(writer.write('sk-live-123')).resolves.toEqual({
      status: 'failed',
      message:
        'Unable to save the model API key to Keychain. Check macOS Keychain access and try again. Details: User interaction is not allowed.',
    });
  });
});

describe('Keychain model API key deleter', () => {
  it('deletes the model API key from the default Keychain entry', async () => {
    const deletePassword = vi.fn(async () => true);
    const deleter = createKeychainModelApiKeyDeleter({
      deletePassword,
    });

    await expect(deleter.delete()).resolves.toEqual({
      status: 'deleted',
    });
    expect(deletePassword).toHaveBeenCalledWith(
      ACTIVITY_WATCH_KEYCHAIN_SERVICE,
      ACTIVITY_WATCH_MODEL_API_KEY_ACCOUNT,
    );
  });

  it('treats a missing Keychain entry as a safe delete result', async () => {
    const deleter = createKeychainModelApiKeyDeleter({
      deletePassword: vi.fn(async () => false),
    });

    await expect(deleter.delete()).resolves.toEqual({
      status: 'deleted',
    });
  });

  it('returns an actionable failure message when Keychain deletion fails', async () => {
    const deleter = createKeychainModelApiKeyDeleter({
      deletePassword: vi.fn(async () => {
        throw new Error('The specified item could not be found in the keychain.');
      }),
    });

    await expect(deleter.delete()).resolves.toEqual({
      status: 'failed',
      message:
        'Unable to delete the model API key from Keychain. Check macOS Keychain access and try again. Details: The specified item could not be found in the keychain.',
    });
  });
});
