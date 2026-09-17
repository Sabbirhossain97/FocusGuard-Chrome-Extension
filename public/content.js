console.log('FocusGuard content script loaded');

let startTime = Date.now();
let currentDomain = window.location.hostname;

chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  const currentTab = tabs[0];
  const currentUrl = currentTab.url;
  console.log('Current URL:', currentUrl)
})

window.addEventListener('beforeunload', () => {
  const timeSpent = Date.now() - startTime;
  if (timeSpent > 1000) { 
    try {
      chrome.runtime.sendMessage({
        action: 'trackTime',
        domain: currentDomain,
        time: timeSpent
      }, (response) => {
        if (chrome.runtime.lastError) {
          console.log('Error sending message:', chrome.runtime.lastError);
        }
      });
    } catch (error) {
      console.log('Error in content script:', error);
    }
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    startTime = Date.now();
  } else {
    const timeSpent = Date.now() - startTime;
    if (timeSpent > 1000) {
      try {
        chrome.runtime.sendMessage({
          action: 'trackTime',
          domain: currentDomain,
          time: timeSpent
        }, (response) => {
          if (chrome.runtime.lastError) {
            console.log('Error sending message:', chrome.runtime.lastError);
          }
        });
      } catch (error) {
        console.log('Error in content script:', error);
      }
    }
  }
});
