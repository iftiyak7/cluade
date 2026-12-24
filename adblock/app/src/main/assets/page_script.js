// Runs in every frame before the page's own scripts. __BRIDGE__ is replaced with a random name at start-up.
(() => {
  'use strict';
  const bridge = window.__BRIDGE__;
  if (!bridge) return;
  // The page itself must not be able to see or call the bridge.
  delete window.__BRIDGE__;

  const css = bridge.styleSheet(location.href);
  if (css === null || css === undefined) return; // Filtering is off for this site.

  if (css) {
    try {
      // Unlike a <style> element, a constructed sheet is not refused by the page's content security policy.
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    } catch (_) {
      const style = document.createElement('style');
      style.textContent = css;
      document.documentElement.append(style);
    }
  }

  if (!/(^|\.)youtube(-nocookie)?\.com$/.test(location.hostname)) return;

  // YouTube serves its ads from the same servers as its videos, so they cannot be blocked by address. Instead the
  // ad entries are taken out of the player's data before the player reads it.
  const AD_KEYS = ['adPlacements', 'adSlots', 'playerAds', 'adBreakHeartbeatParams'];
  const withoutAds = (data) => {
    if (data && typeof data === 'object') {
      for (const key of AD_KEYS) if (key in data) delete data[key];
      if (data.playerResponse) withoutAds(data.playerResponse);
    }
    return data;
  };
  let initial;
  Object.defineProperty(window, 'ytInitialPlayerResponse', {
    configurable: true,
    get: () => initial,
    set: (value) => { initial = withoutAds(value); },
  });
  const parse = JSON.parse;
  JSON.parse = function (...args) { return withoutAds(parse.apply(this, args)); };
  const json = Response.prototype.json;
  Response.prototype.json = function (...args) { return json.apply(this, args).then(withoutAds); };

  // If an ad gets through anyway: mute it, jump to its end and press "skip".
  setInterval(() => {
    const video = document.querySelector('.ad-showing video');
    if (video && Number.isFinite(video.duration)) {
      video.muted = true;
      video.currentTime = video.duration;
    }
    document.querySelector('.ytp-ad-skip-button, .ytp-ad-skip-button-modern, .ytp-skip-ad-button')?.click();
  }, 500);
})();
