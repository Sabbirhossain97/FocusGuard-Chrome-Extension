(function () {
  if (!/^https?:$/i.test(window.location.protocol)) {
    return;
  }

  let lastUrl = window.location.href;

  function redirectIfBlocked() {
    try {
      chrome.runtime.sendMessage(
        { action: 'checkUrl', url: window.location.href },
        (response) => {
          if (chrome.runtime.lastError || !response || !response.blocked) {
            return;
          }

          const params = new URLSearchParams({
            site: response.domain || window.location.hostname,
            url: window.location.href,
          });
          if (document.title) params.set('title', document.title);
          if (response.timer) params.set('timer', String(response.timer));
          window.location.replace(chrome.runtime.getURL('blocked.html') + '?' + params.toString());
        }
      );
    } catch (error) {
      console.log('FocusGuard content script error:', error);
    }
  }

  function checkForUrlChange() {
    if (window.location.href === lastUrl) return;
    lastUrl = window.location.href;
    redirectIfBlocked();
  }

  redirectIfBlocked();
  window.addEventListener('popstate', checkForUrlChange);
  window.addEventListener('hashchange', checkForUrlChange);
  setInterval(checkForUrlChange, 1000);
})();