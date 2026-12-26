declare global {
  interface Window {
    chrome?: typeof chrome;
  }

  const chrome: {
    runtime?: {
      id?: string;
      sendMessage: (message: unknown, callback?: (response: unknown) => void) => void;
      lastError?: { message?: string };
      getURL?: (path: string) => string;
    };
    storage?: {
      local: {
        get: (
          keys: string[] | string | null,
          callback: (result: Record<string, unknown>) => void
        ) => void;
        set: (items: Record<string, unknown>, callback?: () => void) => void;
      };
    };
  } | undefined;
}

export {};
