
// Content script - runs on all pages to track time and check for blocked sites
console.log('FocusGuard content script loaded');

// Track time spent on current page
let startTime = Date.now();
let currentDomain = window.location.hostname;

// Send usage data when the page is about to unload
window.addEventListener('beforeunload', () => {
  const timeSpent = Date.now() - startTime;
  if (timeSpent > 1000) { // Only track if spent more than 1 second
    chrome.runtime.sendMessage({
      action: 'trackTime',
      domain: currentDomain,
      time: timeSpent
    });
  }
});

// Reset start time when page becomes visible again
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    startTime = Date.now();
  } else {
    const timeSpent = Date.now() - startTime;
    if (timeSpent > 1000) {
      chrome.runtime.sendMessage({
        action: 'trackTime',
        domain: currentDomain,
        time: timeSpent
      });
    }
  }
});
