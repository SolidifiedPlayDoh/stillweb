const BLOCKING_FEATURES = [
  {
    id: 'networkBlocking',
    title: 'Network blocking',
    description:
      'Stops ad and tracker requests before they load. Uses EasyList + EasyPrivacy rules compiled for Chrome.',
  },
  {
    id: 'cosmeticFiltering',
    title: 'Cosmetic filtering',
    description:
      'Hides leftover ad boxes, empty slots, and clutter that slips through network blocking.',
  },
  {
    id: 'trackers',
    title: 'Tracker widgets',
    description:
      'Hides visible tracker pixels and embedded analytics widgets on the page.',
  },
];

const EXTRA_FEATURES = [
  {
    id: 'youtube',
    title: 'YouTube ad blocker',
    description:
      'Extra cleanup on YouTube: hides in-player promos, skips ad overlays, and keeps the watch page clean.',
  },
  {
    id: 'annoyances',
    title: 'Annoyances',
    description:
      'Cookie banners, consent popups, newsletter modals, and other “please leave me alone” overlays.',
  },
  {
    id: 'socialWidgets',
    title: 'Social widgets',
    description:
      'Facebook like boxes, tweet embeds, share button bars, and similar social clutter.',
  },
];

let settings = null;

const masterToggle = document.getElementById('master-toggle');
const masterStatus = document.getElementById('master-status');
const blockedCount = document.getElementById('blocked-count');
const activeModules = document.getElementById('active-modules');
const versionLine = document.getElementById('version-line');
const blockingFeatures = document.getElementById('blocking-features');
const extrasFeatures = document.getElementById('extras-features');
const resetButton = document.getElementById('reset-settings');

function countActiveModules(current) {
  if (current.enabled === false) {
    return 0;
  }

  return Object.values(current.features).filter(Boolean).length;
}

function setToggleState(button, on, disabled = false) {
  button.classList.toggle('on', on);
  button.setAttribute('aria-pressed', String(on));
  button.disabled = disabled;
}

function renderFeatureCard(feature, container) {
  const card = document.createElement('article');
  card.className = 'feature-card';
  card.dataset.feature = feature.id;

  const copy = document.createElement('div');
  copy.innerHTML = `<h3>${feature.title}</h3><p>${feature.description}</p>`;

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'toggle';
  toggle.innerHTML = '<span class="knob"></span>';

  toggle.addEventListener('click', async () => {
    if (!settings || settings.enabled === false) {
      return;
    }

    const next = !settings.features[feature.id];
    const response = await chrome.runtime.sendMessage({
      action: 'setSettings',
      settings: {
        features: {
          [feature.id]: next,
        },
      },
    });

    settings = response.settings;
    render();
  });

  card.append(copy, toggle);
  container.appendChild(card);
}

function renderFeatureLists() {
  blockingFeatures.replaceChildren();
  extrasFeatures.replaceChildren();

  for (const feature of BLOCKING_FEATURES) {
    renderFeatureCard(feature, blockingFeatures);
  }

  for (const feature of EXTRA_FEATURES) {
    renderFeatureCard(feature, extrasFeatures);
  }
}

function render() {
  const enabled = settings?.enabled !== false;
  setToggleState(masterToggle, enabled);
  masterStatus.textContent = enabled ? 'On' : 'Off';
  blockedCount.textContent = String(window.__stillwebBlocked || 0);
  activeModules.textContent = String(countActiveModules(settings || { enabled: false, features: {} }));

  for (const container of [blockingFeatures, extrasFeatures]) {
    for (const card of container.querySelectorAll('.feature-card')) {
      const featureId = card.dataset.feature;
      const toggle = card.querySelector('.toggle');
      const on = enabled && settings?.features?.[featureId] !== false;
      setToggleState(toggle, on, !enabled);
      card.classList.toggle('disabled', !enabled);
    }
  }
}

async function refreshStatus() {
  const status = await chrome.runtime.sendMessage({ action: 'getStatus' });
  settings = status.settings;
  window.__stillwebBlocked = status.blocked || 0;
  render();
}

function bindNavigation() {
  for (const button of document.querySelectorAll('.nav-item')) {
    button.addEventListener('click', () => {
      const section = button.dataset.section;

      for (const nav of document.querySelectorAll('.nav-item')) {
        nav.classList.toggle('active', nav === button);
      }

      for (const panel of document.querySelectorAll('.section')) {
        panel.classList.toggle('active', panel.id === `section-${section}`);
      }
    });
  }
}

masterToggle.addEventListener('click', async () => {
  const next = !(settings?.enabled !== false);
  const response = await chrome.runtime.sendMessage({
    action: 'setEnabled',
    enabled: next,
  });
  settings = response.settings;
  render();
});

resetButton.addEventListener('click', async () => {
  const response = await chrome.runtime.sendMessage({ action: 'resetSettings' });
  settings = response.settings;
  render();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') {
    return;
  }

  if (changes.stillweb_settings) {
    settings = changes.stillweb_settings.newValue;
    render();
  }

  if (changes.stillweb_update || changes.stillweb_update_dismissed) {
    refreshUpdateCard();
  }
});

const updateCard = document.getElementById('update-card');
const updateCardTitle = document.getElementById('update-card-title');
const updateCardAction = document.getElementById('update-card-action');
const updateCardSteps = document.getElementById('update-card-steps');
const updateCardDismiss = document.getElementById('update-card-dismiss');

let pendingOptionsUpdate = null;

function showUpdateCard(info) {
  pendingOptionsUpdate = info;
  updateCardTitle.textContent = `StillWeb v${info.version}`;
  updateCard.hidden = false;
  updateCard.classList.remove('hidden');
  updateCardSteps.hidden = true;
  updateCardSteps.classList.add('hidden');
  updateCardAction.disabled = false;
  updateCardAction.textContent = 'Get update';
}

function hideUpdateCard() {
  pendingOptionsUpdate = null;
  updateCard.hidden = true;
  updateCard.classList.add('hidden');
}

async function refreshUpdateCard() {
  const response = await chrome.runtime.sendMessage({ action: 'getUpdateInfo' });

  if (response.notify && response.info) {
    showUpdateCard(response.info);
    return;
  }

  hideUpdateCard();
}

updateCardAction?.addEventListener('click', async () => {
  if (!pendingOptionsUpdate?.downloadUrl) {
    return;
  }

  updateCardAction.disabled = true;
  updateCardAction.textContent = 'Downloading…';

  const result = await chrome.runtime.sendMessage({
    action: 'startUpdate',
    downloadUrl: pendingOptionsUpdate.downloadUrl,
  });

  if (result?.ok) {
    updateCardSteps.hidden = false;
    updateCardSteps.classList.remove('hidden');
    updateCardAction.textContent = 'Downloaded';
  } else {
    updateCardAction.disabled = false;
    updateCardAction.textContent = 'Get update';
  }
});

updateCardDismiss?.addEventListener('click', async () => {
  if (!pendingOptionsUpdate?.version) {
    hideUpdateCard();
    return;
  }

  await chrome.runtime.sendMessage({
    action: 'dismissUpdate',
    version: pendingOptionsUpdate.version,
  });
  hideUpdateCard();
});

versionLine.textContent = `v${chrome.runtime.getManifest().version}`;
renderFeatureLists();
bindNavigation();
refreshStatus();
refreshUpdateCard();
setInterval(refreshStatus, 2000);
setInterval(refreshUpdateCard, 5000);
