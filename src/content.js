import { DOMMonitor, extractFeaturesFromDOM, injectScript } from '@ghostery/adblocker-content';
import { querySelectorAll } from '@ghostery/adblocker-extended-selectors';
import {
  ANNOYANCES_CSS,
  SOCIAL_WIDGETS_CSS,
  TRACKER_WIDGETS_CSS,
} from './shared/extra-styles.js';
import { isCosmeticActive, isFeatureActive } from './shared/settings.js';
import { disableYouTubeBlocking, enableYouTubeBlocking, isYouTubePage } from './content/youtube.js';

const STYLE_ID = 'stillweb-cosmetics';
const EXTRA_STYLE_ID = 'stillweb-extras';

let settings = null;
let monitor = null;

function injectStyles(css, id = STYLE_ID) {
  if (!css) {
    return;
  }

  let node = document.getElementById(id);
  if (!node) {
    node = document.createElement('style');
    node.id = id;
    node.textContent = css;
    (document.head || document.documentElement).appendChild(node);
    return;
  }

  if (!node.textContent.includes(css)) {
    node.textContent = `${node.textContent}\n${css}`;
  }
}

function removeStyle(id) {
  document.getElementById(id)?.remove();
}

function injectScripts(scripts) {
  for (const script of scripts) {
    injectScript(script, document);
  }
}

function applyExtendedRules(extended) {
  for (const rule of extended) {
    try {
      const nodes = querySelectorAll(rule.ast, document);
      for (const node of nodes) {
        if (node instanceof HTMLElement) {
          node.style.setProperty('display', 'none', 'important');
        }
      }
    } catch {
      /* ignore invalid selector on page */
    }
  }
}

async function loadSettings() {
  const response = await chrome.runtime.sendMessage({ action: 'getSettings' });
  settings = response?.settings || null;
  return settings;
}

async function requestCosmetics(lifecycle, features = { classes: [], hrefs: [], ids: [] }) {
  const response = await chrome.runtime.sendMessage({
    action: 'getCosmeticsFilters',
    lifecycle,
    classes: features.classes,
    hrefs: features.hrefs,
    ids: features.ids,
  });

  if (!response?.active) {
    return;
  }

  if (response.styles) {
    injectStyles(response.styles);
  }

  if (response.scripts?.length) {
    injectScripts(response.scripts);
  }

  if (response.extended?.length) {
    applyExtendedRules(response.extended);
  }
}

function applyExtraStyles() {
  removeStyle(EXTRA_STYLE_ID);

  if (!settings || !isCosmeticActive(settings)) {
    return;
  }

  const chunks = [];

  if (isFeatureActive(settings, 'trackers')) {
    chunks.push(TRACKER_WIDGETS_CSS);
  }

  if (isFeatureActive(settings, 'annoyances')) {
    chunks.push(ANNOYANCES_CSS);
  }

  if (isFeatureActive(settings, 'socialWidgets')) {
    chunks.push(SOCIAL_WIDGETS_CSS);
  }

  if (chunks.length > 0) {
    injectStyles(chunks.join('\n'), EXTRA_STYLE_ID);
  }
}

function applyYouTubeMode() {
  if (!settings || !isFeatureActive(settings, 'youtube') || !isYouTubePage()) {
    disableYouTubeBlocking();
    return;
  }

  enableYouTubeBlocking();
}

function stopMonitor() {
  if (monitor) {
    monitor.stop();
    monitor = null;
  }
}

function startMonitor() {
  if (monitor || !settings || !isCosmeticActive(settings)) {
    return;
  }

  monitor = new DOMMonitor((update) => {
    if (!settings || !isCosmeticActive(settings)) {
      return;
    }

    if (update.type === 'features') {
      requestCosmetics('dom-update', update).catch(() => {});
      return;
    }

    const features = extractFeaturesFromDOM(update.elements);
    if (features.classes.length || features.hrefs.length || features.ids.length) {
      requestCosmetics('dom-update', features).catch(() => {});
    }
  });

  monitor.queryAll(window);
  monitor.start(window);
}

async function applySettings(nextSettings) {
  settings = nextSettings;

  if (!settings || settings.enabled === false) {
    stopMonitor();
    removeStyle(STYLE_ID);
    removeStyle(EXTRA_STYLE_ID);
    disableYouTubeBlocking();
    return;
  }

  applyExtraStyles();
  applyYouTubeMode();

  if (isCosmeticActive(settings)) {
    await requestCosmetics('start', { classes: [], hrefs: [], ids: [] });
    startMonitor();
  } else {
    stopMonitor();
    removeStyle(STYLE_ID);
  }
}

async function boot() {
  await loadSettings();
  await applySettings(settings);
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !changes.stillweb_settings) {
    return;
  }

  applySettings(changes.stillweb_settings.newValue).catch(() => {});
});

boot().catch(() => {});
