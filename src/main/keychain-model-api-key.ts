export const ACTIVITY_WATCH_KEYCHAIN_SERVICE = 'activity-watch';
export const ACTIVITY_WATCH_MODEL_API_KEY_ACCOUNT = 'model-api-key';

export type ActivityWatchModelApiKeyReadResult =
  | {
      status: 'found';
      apiKey: string;
    }
  | {
      status: 'missing';
    };

export type ActivityWatchKeychainReadPassword = (
  service: string,
  account: string,
) => Promise<string | null | undefined>;

export type ActivityWatchKeychainWritePassword = (
  service: string,
  account: string,
  password: string,
) => Promise<void>;

export type ActivityWatchKeychainDeletePassword = (
  service: string,
  account: string,
) => Promise<boolean>;

export type ActivityWatchModelApiKeyWriteResult =
  | {
      status: 'saved';
    }
  | {
      status: 'failed';
      message: string;
    };

export type ActivityWatchModelApiKeyDeleteResult =
  | {
      status: 'deleted';
    }
  | {
      status: 'failed';
      message: string;
    };

export interface KeychainModelApiKeyReader {
  read(): Promise<ActivityWatchModelApiKeyReadResult>;
}

export interface KeychainModelApiKeyWriter {
  write(apiKey: string): Promise<ActivityWatchModelApiKeyWriteResult>;
}

export interface KeychainModelApiKeyDeleter {
  delete(): Promise<ActivityWatchModelApiKeyDeleteResult>;
}

export interface KeychainModelApiKeyReaderDependencies {
  readPassword: ActivityWatchKeychainReadPassword;
  service?: string;
  account?: string;
}

export interface KeychainModelApiKeyWriterDependencies {
  writePassword: ActivityWatchKeychainWritePassword;
  service?: string;
  account?: string;
}

export interface KeychainModelApiKeyDeleterDependencies {
  deletePassword: ActivityWatchKeychainDeletePassword;
  service?: string;
  account?: string;
}

export function createKeychainModelApiKeyReader(
  dependencies: KeychainModelApiKeyReaderDependencies,
): KeychainModelApiKeyReader {
  const service =
    dependencies.service ?? ACTIVITY_WATCH_KEYCHAIN_SERVICE;
  const account =
    dependencies.account ?? ACTIVITY_WATCH_MODEL_API_KEY_ACCOUNT;

  return {
    async read() {
      const apiKey = await dependencies.readPassword(service, account);

      if (typeof apiKey !== 'string' || apiKey.trim().length === 0) {
        return { status: 'missing' };
      }

      return {
        status: 'found',
        apiKey,
      };
    },
  };
}

export function createKeychainModelApiKeyWriter(
  dependencies: KeychainModelApiKeyWriterDependencies,
): KeychainModelApiKeyWriter {
  const service =
    dependencies.service ?? ACTIVITY_WATCH_KEYCHAIN_SERVICE;
  const account =
    dependencies.account ?? ACTIVITY_WATCH_MODEL_API_KEY_ACCOUNT;

  return {
    async write(apiKey) {
      try {
        await dependencies.writePassword(service, account, apiKey);

        return {
          status: 'saved',
        };
      } catch (error) {
        return {
          status: 'failed',
          message:
            'Unable to save the model API key to Keychain. Check macOS Keychain access and try again. Details: ' +
            getErrorMessage(error),
        };
      }
    },
  };
}

export function createKeychainModelApiKeyDeleter(
  dependencies: KeychainModelApiKeyDeleterDependencies,
): KeychainModelApiKeyDeleter {
  const service =
    dependencies.service ?? ACTIVITY_WATCH_KEYCHAIN_SERVICE;
  const account =
    dependencies.account ?? ACTIVITY_WATCH_MODEL_API_KEY_ACCOUNT;

  return {
    async delete() {
      try {
        await dependencies.deletePassword(service, account);

        return {
          status: 'deleted',
        };
      } catch (error) {
        return {
          status: 'failed',
          message:
            'Unable to delete the model API key from Keychain. Check macOS Keychain access and try again. Details: ' +
            getErrorMessage(error),
        };
      }
    },
  };
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
}
