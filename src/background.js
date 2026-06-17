import { parse } from 'tldts-experimental';
import { FiltersEngine } from '@ghostery/adblocker';
import {
  DEFAULT_SETTINGS,
  isCosmeticActive,
  isNetworkActive,
  mergeSettings,
  SETTINGS_KEY,
} from './shared/settings.js';

const BLOCKED_KEY = 'stillweb_blocked';

let engine = null;
let settings = mergeSettings(DEFAULT_SETTINGS);
let ruleSetIds = [];

async function loadSettings() {
  const stored = await chrome.storage.local.get([
    SETTINGS_KEY,
    BLOCKED_KEY,
    'stillweb_enabled',
  ]);

  if (stored[SETTINGS_KEY]) {
    settings = mergeSettings(stored[SETTINGS_KEY]);
  } else if (stored.stillweb_enabled !== undefined) {
    settings = mergeSettings({ enabled: stored.stillweb_enabled !== false });
    await chrome.storage.local.set({ [SETTINGS_KEY]: settings });
  } else {
    settings = mergeSettings(DEFAULT_SETTINGS);
  }

  return stored;
}

async function saveSettings(partial) {
  settings = mergeSettings({
    enabled: partial.enabled ?? settings.enabled,
    features: {
      ...settings.features,
      ...(partial.features || {}),
    },
  });
  await chrome.storage.local.set({ [SETTINGS_KEY]: settings });
  await applyNetworkRules();
}

async function loadEngine() {
  const response = await fetch(chrome.runtime.getURL('dist/engine.bin'));
  const buffer = new Uint8Array(await response.arrayBuffer());
  engine = FiltersEngine.deserialize(buffer);
}

async function loadRuleSetIds() {
  const rulesets = await chrome.declarativeNetRequest.getEnabledRulesets();
  if (rulesets.length > 0) {
    ruleSetIds = rulesets;
    return;
  }

  const manifest = chrome.runtime.getManifest();
  ruleSetIds = (manifest.declarative_net_request?.rule_resources || []).map(
    (entry) => entry.id,
  );
}

async function applyNetworkRules() {
  if (ruleSetIds.length === 0) {
    await loadRuleSetIds();
  }

  if (ruleSetIds.length === 0) {
    return;
  }

  const shouldBlock = isNetworkActive(settings);

  await chrome.declarativeNetRequest.updateEnabledRulesets({
    enableRulesetIds: shouldBlock ? ruleSetIds : [],
    disableRulesetIds: shouldBlock ? [] : ruleSetIds,
  });
}

async function incrementBlocked(by = 1) {
  const stored = await chrome.storage.local.get(BLOCKED_KEY);
  const next = (stored[BLOCKED_KEY] || 0) + by;
  await chrome.storage.local.set({ [BLOCKED_KEY]: next });
}

function handleCosmeticsMessage(msg, sender) {
  if (!engine || !isCosmeticActive(settings)) {
    return { active: false, styles: '', scripts: [], extended: [] };
  }

  if (!sender.tab?.id || sender.frameId === undefined) {
    return { active: false, styles: '', scripts: [], extended: [] };
  }

  const url = sender.url || sender.tab.url || '';
  const parsed = parse(url);
  const hostname = parsed.hostname || '';
  const domain = parsed.domain || '';

  if (msg.lifecycle === 'start' && sender.frameId === 0) {
    return engine.getCosmeticsFilters({
      domain,
      hostname,
      url,
      classes: msg.classes,
      hrefs: msg.hrefs,
      ids: msg.ids,
      getBaseRules: true,
      getInjectionRules: false,
      getExtendedRules: false,
      getRulesFromDOM: false,
      getRulesFromHostname: false,
      callerContext: {
        tabId: sender.tab.id,
        frameId: sender.frameId,
      },
    });
  }

  return engine.getCosmeticsFilters({
    domain,
    hostname,
    url,
    classes: msg.classes,
    hrefs: msg.hrefs,
    ids: msg.ids,
    getBaseRules: false,
    getInjectionRules: msg.lifecycle === 'start',
    getExtendedRules: msg.lifecycle === 'start',
    getRulesFromHostname: msg.lifecycle === 'start',
    getRulesFromDOM: msg.lifecycle === 'dom-update',
    callerContext: {
      tabId: sender.tab.id,
      frameId: sender.frameId,
    },
  });
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === 'getSettings') {
    sendResponse({ settings });
    return false;
  }

  if (msg.action === 'setSettings') {
    saveSettings(msg.settings || {})
      .then(() => sendResponse({ settings }))
      .catch(() => sendResponse({ settings }));
    return true;
  }

  if (msg.action === 'resetSettings') {
    saveSettings(DEFAULT_SETTINGS)
      .then(() => sendResponse({ settings }))
      .catch(() => sendResponse({ settings }));
    return true;
  }

  if (msg.action === 'getStatus') {
    chrome.storage.local
      .get(BLOCKED_KEY)
      .then((stored) => {
        sendResponse({
          enabled: settings.enabled !== false,
          blocked: stored[BLOCKED_KEY] || 0,
          settings,
        });
      })
      .catch(() => {
        sendResponse({
          enabled: settings.enabled !== false,
          blocked: 0,
          settings,
        });
      });
    return true;
  }

  if (msg.action === 'setEnabled') {
    saveSettings({ ...settings, enabled: Boolean(msg.enabled) })
      .then(() => sendResponse({ enabled: settings.enabled !== false, settings }))
      .catch(() => sendResponse({ enabled: settings.enabled !== false, settings }));
    return true;
  }

  if (msg.action === 'getCosmeticsFilters') {
    try {
      sendResponse(handleCosmeticsMessage(msg, sender));
    } catch {
      sendResponse({ active: false, styles: '', scripts: [], extended: [] });
    }
    return false;
  }

  return false;
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !changes[SETTINGS_KEY]) {
    return;
  }

  settings = mergeSettings(changes[SETTINGS_KEY].newValue);
  applyNetworkRules().catch(() => {});
});

chrome.declarativeNetRequest.onRuleMatchedDebug?.addListener(() => {
  if (isNetworkActive(settings)) {
    incrementBlocked().catch(() => {});
  }
});

async function bootstrap() {
  await loadSettings();
  await loadRuleSetIds();
  await loadEngine();
  await applyNetworkRules();
  chrome.alarms.create('stillweb-heartbeat', { periodInMinutes: 60 });
}

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'stillweb-heartbeat') {
    chrome.storage.local.get(BLOCKED_KEY).catch(() => {});
  }
});

bootstrap().catch((error) => {
  console.error('[StillWeb] failed to start', error);
});
