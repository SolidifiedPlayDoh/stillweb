import { YOUTUBE_CSS } from '../shared/extra-styles.js';

const STYLE_ID = 'stillweb-youtube';

const SKIP_SELECTORS = [
  '.ytp-ad-skip-button',
  '.ytp-skip-ad-button',
  '.ytp-ad-skip-button-modern',
  '.ytp-ad-skip-button-slot button',
  '.ytp-ad-skip-button-container button',
  'button.ytp-ad-skip-button',
  'button[class*="ytp-ad-skip"]',
  '.ytp-ad-skip-button-modern.ytp-button',
  '.videoAdUiSkipButton',
];

const OVERLAY_CLOSE_SELECTORS = [
  '.ytp-ad-overlay-close-button',
  '.ytp-ad-overlay-close-container button',
  '.ytp-ad-overlay-container .ytp-ad-overlay-close-button',
];

const PURGE_SELECTORS = [
  '.ytp-ad-module',
  '#player-ads',
  '.video-ads',
  '.ytp-ad-player-overlay',
  '.ytp-ad-player-overlay-instream-info',
  '.ytp-ad-action-interstitial',
  '.ytp-ad-preview-container',
  '.ytp-ad-text',
  '.ytp-ad-image',
  'ytd-ad-slot-renderer',
  'ytd-display-ad-renderer',
  'ytd-promoted-sparkles-web-renderer',
  'ytd-action-companion-ad-renderer',
  'ytd-carousel-ad-renderer',
  'ytd-in-feed-ad-layout-renderer',
  'ytd-banner-promo-renderer',
  'ytd-compact-promoted-video-renderer',
  'ytd-promoted-video-renderer',
  'ytd-promoted-sparkles-text-search-renderer',
  'ytd-search-pyv-renderer',
  'yt-mealbar-promo-renderer',
  'ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-ads"]',
];

function injectStyle(css) {
  if (document.getElementById(STYLE_ID)) {
    return;
  }

  const node = document.createElement('style');
  node.id = STYLE_ID;
  node.textContent = css;
  (document.head || document.documentElement).appendChild(node);
}

function clickFirstVisible(selectors) {
  for (const selector of selectors) {
    const button = document.querySelector(selector);
    if (button instanceof HTMLElement && button.offsetParent !== null) {
      button.click();
      return true;
    }
  }

  return false;
}

function isAdPlaying() {
  const player = document.querySelector('#movie_player, .html5-video-player');
  if (!(player instanceof HTMLElement)) {
    return false;
  }

  return (
    player.classList.contains('ad-showing') ||
    player.classList.contains('ad-interrupting') ||
    Boolean(
      document.querySelector(
        '.ytp-ad-player-overlay, .ytp-ad-action-interstitial, .ytp-ad-preview-container',
      ),
    )
  );
}

function fastForwardAdVideo() {
  if (!isAdPlaying()) {
    return;
  }

  const player = document.querySelector('#movie_player, .html5-video-player');
  if (!(player instanceof HTMLElement)) {
    return;
  }

  const video = player.querySelector('video');
  if (video && Number.isFinite(video.duration) && video.duration > 0) {
    video.playbackRate = 16;
    video.currentTime = Math.max(video.currentTime, video.duration - 0.05);
    video.muted = true;
  }

  if (typeof player.skipAd === 'function') {
    try {
      player.skipAd();
    } catch {
      /* ignore */
    }
  }

  clickFirstVisible(SKIP_SELECTORS);
}

function purgePromotedItems() {
  for (const item of document.querySelectorAll('ytd-rich-item-renderer')) {
    if (
      item.querySelector(
        'ytd-ad-slot-renderer, ytd-display-ad-renderer, ytd-promoted-sparkles-web-renderer, ytd-in-feed-ad-layout-renderer',
      )
    ) {
      item.remove();
    }
  }

  for (const selector of PURGE_SELECTORS) {
    document.querySelectorAll(selector).forEach((node) => node.remove());
  }
}

function tick() {
  purgePromotedItems();
  clickFirstVisible(OVERLAY_CLOSE_SELECTORS);
  clickFirstVisible(SKIP_SELECTORS);
  fastForwardAdVideo();
}

let intervalId = null;
let observer = null;

export function enableYouTubeBlocking() {
  injectStyle(YOUTUBE_CSS);
  tick();

  if (!intervalId) {
    intervalId = window.setInterval(tick, 250);
  }

  if (!observer) {
    observer = new MutationObserver(tick);
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }
}

export function disableYouTubeBlocking() {
  if (intervalId) {
    window.clearInterval(intervalId);
    intervalId = null;
  }

  if (observer) {
    observer.disconnect();
    observer = null;
  }

  document.getElementById(STYLE_ID)?.remove();
}

export function isYouTubePage() {
  const host = window.location.hostname;
  return host === 'youtube.com' || host.endsWith('.youtube.com') || host === 'youtu.be';
}
