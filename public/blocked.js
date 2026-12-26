const urlParams = new URLSearchParams(window.location.search);
const site = urlParams.get('site');
const returnUrl = urlParams.get('url');
const originalTitle = urlParams.get('title');
const timerParam = Number(urlParams.get('timer'));

function getSiteLabel() {
  if (originalTitle && originalTitle.trim()) return originalTitle.trim();
  return site || 'Blocked site';
}

function getSafeReturnUrl() {
  try {
    if (returnUrl) {
      const parsed = new URL(returnUrl);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.toString();
      }
    }
  } catch (error) {
    // Fall through to the domain homepage.
  }
  return site ? `https://${site}` : '';
}

function formatRemaining(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return minutes + ':' + String(seconds).padStart(2, '0');
}

document.title = getSiteLabel();

function startBlockedPage() {
  const siteName = document.getElementById('siteName');
  const timerBox = document.getElementById('timer');
  const timeLeft = document.getElementById('timeLeft');

  function renderTimer(expiry) {
    if (!timerBox || !timeLeft) return;

    if (!expiry) {
      timerBox.style.display = 'none';
      return;
    }

    const remaining = expiry - Date.now();
    timeLeft.textContent = formatRemaining(Math.max(0, remaining));
    timerBox.style.display = 'block';
  }

  function restoreSite() {
    const target = getSafeReturnUrl();
    if (!target) return;
    window.location.replace(target);
  }

  function refreshTimer() {
    if (!site || !chrome.runtime || !chrome.runtime.sendMessage) {
      if (timerParam) renderTimer(timerParam);
      return;
    }

    chrome.runtime.sendMessage({ action: 'getBlockInfo', domain: site }, (response) => {
      if (chrome.runtime.lastError || !response) {
        if (timerParam) {
          renderTimer(timerParam);
          if (Date.now() >= timerParam) restoreSite();
        }
        return;
      }

      if (!response.blocked) {
        restoreSite();
        return;
      }

      renderTimer(response.timer || timerParam || null);
      if (response.timer && Date.now() >= response.timer) {
        restoreSite();
      }
    });
  }

  if (site && siteName) {
    siteName.textContent = site;
  }

  if (timerParam) renderTimer(timerParam);
  refreshTimer();
  setInterval(refreshTimer, 1000);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startBlockedPage);
} else {
  startBlockedPage();
}
