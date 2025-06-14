
// Background script for Chrome extension
let blockedSites = new Set();
let timers = new Map();
let usageData = new Map();
let currentSession = new Map();

// Load data from storage
chrome.storage.local.get(['blockedSites', 'timers', 'usageData'], (result) => {
  if (result.blockedSites) {
    blockedSites = new Set(result.blockedSites);
  }
  if (result.timers) {
    timers = new Map(Object.entries(result.timers));
  }
  if (result.usageData) {
    usageData = new Map(Object.entries(result.usageData));
  }
});

// Track tab usage
chrome.tabs.onActivated.addListener((activeInfo) => {
  chrome.tabs.get(activeInfo.tabId, (tab) => {
    if (tab.url) {
      trackUsage(tab.url);
    }
  });
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    checkBlocked(tab.url, tabId);
    trackUsage(tab.url);
  }
});

function trackUsage(url) {
  try {
    const domain = new URL(url).hostname;
    const today = new Date().toDateString();
    const key = `${domain}_${today}`;
    
    if (currentSession.has(domain)) {
      const startTime = currentSession.get(domain);
      const timeSpent = Date.now() - startTime;
      
      if (usageData.has(key)) {
        usageData.set(key, usageData.get(key) + timeSpent);
      } else {
        usageData.set(key, timeSpent);
      }
    }
    
    currentSession.set(domain, Date.now());
    
    // Save to storage
    chrome.storage.local.set({
      usageData: Object.fromEntries(usageData)
    });
  } catch (e) {
    console.log('Error tracking usage:', e);
  }
}

function checkBlocked(url, tabId) {
  try {
    const domain = new URL(url).hostname;
    
    if (blockedSites.has(domain)) {
      const timer = timers.get(domain);
      if (timer && Date.now() < timer) {
        // Still blocked
        chrome.tabs.update(tabId, {
          url: chrome.runtime.getURL('blocked.html') + '?site=' + encodeURIComponent(domain)
        });
      } else if (timer && Date.now() >= timer) {
        // Timer expired, remove from blocked sites
        blockedSites.delete(domain);
        timers.delete(domain);
        chrome.storage.local.set({
          blockedSites: Array.from(blockedSites),
          timers: Object.fromEntries(timers)
        });
      }
    }
  } catch (e) {
    console.log('Error checking blocked site:', e);
  }
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'blockSite') {
    blockedSites.add(request.domain);
    if (request.timer) {
      timers.set(request.domain, Date.now() + request.timer * 60000);
    }
    
    chrome.storage.local.set({
      blockedSites: Array.from(blockedSites),
      timers: Object.fromEntries(timers)
    });
    
    sendResponse({ success: true });
  } else if (request.action === 'unblockSite') {
    blockedSites.delete(request.domain);
    timers.delete(request.domain);
    
    chrome.storage.local.set({
      blockedSites: Array.from(blockedSites),
      timers: Object.fromEntries(timers)
    });
    
    sendResponse({ success: true });
  } else if (request.action === 'getBlocked') {
    const blocked = Array.from(blockedSites).map(domain => ({
      domain,
      timer: timers.get(domain) || null
    }));
    sendResponse({ blocked });
  } else if (request.action === 'getUsage') {
    const today = new Date().toDateString();
    const todayUsage = new Map();
    
    for (const [key, time] of usageData.entries()) {
      if (key.endsWith(today)) {
        const domain = key.replace(`_${today}`, '');
        todayUsage.set(domain, time);
      }
    }
    
    sendResponse({ usage: Object.fromEntries(todayUsage) });
  }
});
