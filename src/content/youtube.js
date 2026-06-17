import { YOUTUBE_CSS } from '../shared/extra-styles.js';

const STYLE_ID = 'stillweb-youtube';

function injectStyle(css) {
  if (document.getElementById(STYLE_ID)) {
    return;
  }

  const node = document.createElement('style');
  node.id = STYLE_ID;
  node.textContent = css;
  (document.head || document.documentElement).appendChild(node);
}

function clickSkipButtons() {
  for (const selector of ['.ytp-ad-skip-button', '.ytp-skip-ad-button', '.ytp-ad-skip-button-modern']) {
    const button = document.querySelector(selector);
    if (button instanceof HTMLElement) {
      button.click();
    }
  }
}

function fastForwardAdVideo() {
  const player = document.querySelector('#movie_player, .html5-video-player');
  if (!(player instanceof HTMLElement) || !player.classList.contains('ad-showing')) {
    return;
  }

  const video = player.querySelector('video');
  if (video && Number.isFinite(video.duration) && video.duration > 0) {
    video.currentTime = video.duration;
  }

  clickSkipButtons();
}

function purgeAdNodes() {
  for (const selector of ['.ytp-ad-module', '#player-ads', '.video-ads', '.ytp-ad-player-overlay']) {
    document.querySelectorAll(selector).forEach((node) => node.remove());
  }
}

function tick() {
  purgeAdNodes();
  clickSkipButtons();
  fastForwardAdVideo();
}

let intervalId = null;
let observer = null;

export function enableYouTubeBlocking() {
  injectStyle(YOUTUBE_CSS);
  tick();

  if (!intervalId) {
    intervalId = window.setInterval(tick, 400);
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
