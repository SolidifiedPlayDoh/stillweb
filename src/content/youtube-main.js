/**
 * Runs in the page MAIN world before YouTube scripts.
 * Strips ad payloads from API responses so the player never enters ad mode.
 */
(function stillwebYoutubeMain() {
  'use strict';

  if (window.__STILLWEB_YT_MAIN__) {
    return;
  }

  window.__STILLWEB_YT_MAIN__ = true;

  const AD_KEYS = new Set([
    'adPlacements',
    'playerAds',
    'adSlots',
    'adBreakHeartbeatParams',
    'adLayout',
    'adPreview',
    'adParams',
    'adSlot',
    'adPlacement',
    'playerLegacyDesktopWatchAdsRenderer',
    'adSlotRenderer',
    'instreamSurveyAdRenderer',
  ]);

  const YOUTUBEI_RE =
    /\/youtubei\/v1\/(player|next|browse|search|guide|reel|get_watch|account)/;

  function isAdKey(key) {
    if (AD_KEYS.has(key)) {
      return true;
    }

    return (
      key.includes('adPlacement') ||
      key.includes('playerAds') ||
      key.includes('adSlot') ||
      key.includes('AdRenderer') ||
      key.endsWith('AdsRenderer') ||
      /^ad[A-Z]/.test(key)
    );
  }

  function cleanse(value, depth = 0) {
    if (!value || typeof value !== 'object' || depth > 14) {
      return value;
    }

    if (Array.isArray(value)) {
      return value
        .filter((entry) => {
          if (!entry || typeof entry !== 'object') {
            return true;
          }

          const renderer = entry.adSlotRenderer || entry.playerLegacyDesktopWatchAdsRenderer;
          return !renderer;
        })
        .map((entry) => cleanse(entry, depth + 1));
    }

    const out = {};

    for (const [key, child] of Object.entries(value)) {
      if (isAdKey(key)) {
        continue;
      }

      out[key] = cleanse(child, depth + 1);
    }

    return out;
  }

  function shouldCleanseText(text) {
    return (
      typeof text === 'string' &&
      (text.includes('adPlacements') ||
        text.includes('playerAds') ||
        text.includes('adSlots') ||
        text.includes('adBreakHeartbeatParams') ||
        text.includes('playerLegacyDesktopWatchAdsRenderer'))
    );
  }

  function isYoutubeiUrl(url) {
    return typeof url === 'string' && YOUTUBEI_RE.test(url);
  }

  const originalParse = JSON.parse;
  JSON.parse = function parseProxy(text, reviver) {
    const parsed = originalParse.call(this, text, reviver);

    if (!shouldCleanseText(text)) {
      return parsed;
    }

    try {
      return cleanse(parsed);
    } catch {
      return parsed;
    }
  };

  const originalFetch = window.fetch;
  window.fetch = async function fetchProxy(input, init) {
    const response = await originalFetch.call(this, input, init);
    const url = typeof input === 'string' ? input : input?.url || '';

    if (!isYoutubeiUrl(url)) {
      return response;
    }

    try {
      const clone = response.clone();
      const data = cleanse(await clone.json());
      return new Response(JSON.stringify(data), {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
      });
    } catch {
      return response;
    }
  };

  const originalResponseJson = Response.prototype.json;
  Response.prototype.json = async function jsonProxy(...args) {
    const data = await originalResponseJson.apply(this, args);
    return cleanse(data);
  };

  function trapInitialProperty(name) {
    let stored;

    Object.defineProperty(window, name, {
      configurable: true,
      enumerable: true,
      get() {
        return stored;
      },
      set(value) {
        stored = cleanse(value);
      },
    });
  }

  trapInitialProperty('ytInitialPlayerResponse');
  trapInitialProperty('ytInitialData');

  function trySkipAdPlayback() {
    const player = document.getElementById('movie_player');
    if (!(player instanceof HTMLElement)) {
      return;
    }

    if (typeof player.skipAd === 'function') {
      try {
        player.skipAd();
      } catch {
        /* ignore */
      }
    }

    const video = player.querySelector('video');
    if (
      video &&
      (player.classList.contains('ad-showing') || player.classList.contains('ad-interrupting')) &&
      Number.isFinite(video.duration) &&
      video.duration > 0
    ) {
      video.currentTime = video.duration;
      video.playbackRate = 16;
    }
  }

  function tick() {
    trySkipAdPlayback();
  }

  window.setInterval(tick, 250);
  document.addEventListener('DOMContentLoaded', tick, { once: true });
})();
