
declare global {
  interface Window {
    chrome?: {
      runtime?: {
        sendMessage: (message: any, callback?: (response: any) => void) => void;
        lastError?: chrome.runtime.LastError;
      };
    };
  }
  
  const chrome: {
    runtime: {
      sendMessage: (message: any, callback?: (response: any) => void) => void;
      lastError?: chrome.runtime.LastError;
    };
  } | undefined;
}

export {};
