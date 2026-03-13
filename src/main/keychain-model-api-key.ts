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

export interface KeychainModelApiKeyReader {
  read(): Promise<ActivityWatchModelApiKeyReadResult>;
}

export interface KeychainModelApiKeyReaderDependencies {
  readPassword: ActivityWatchKeychainReadPassword;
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
