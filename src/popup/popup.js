const statusText = document.getElementById('status-text');
const blockedCount = document.getElementById('blocked-count');
const toggle = document.getElementById('toggle');
const openOptions = document.getElementById('open-options');
const updateBanner = document.getElementById('update-banner');
const updateVersion = document.getElementById('update-version');
const currentVersion = document.getElementById('current-version');
const updateNow = document.getElementById('update-now');
const updateDismiss = document.getElementById('update-dismiss');
const updateSteps = document.getElementById('update-steps');

let pendingUpdate = null;

function render(enabled, blocked) {
  statusText.textContent = enabled ? 'On' : 'Off';
  blockedCount.textContent = String(blocked);
  toggle.classList.toggle('on', enabled);
  toggle.setAttribute('aria-pressed', String(enabled));
}

function showUpdateBanner(updateInfo) {
  pendingUpdate = updateInfo;
  updateVersion.textContent = `v${updateInfo.version}`;
  currentVersion.textContent = `v${updateInfo.currentVersion}`;
  updateBanner.hidden = false;
  updateBanner.classList.remove('hidden');
  updateSteps.hidden = true;
  updateSteps.classList.add('hidden');
}

function hideUpdateBanner() {
  pendingUpdate = null;
  updateBanner.hidden = true;
  updateBanner.classList.add('hidden');
}

async function refreshUpdate() {
  const response = await chrome.runtime.sendMessage({ action: 'getUpdateInfo' });

  if (response.notify && response.info) {
    showUpdateBanner(response.info);
    return;
  }

  hideUpdateBanner();
}

async function refresh() {
  const status = await chrome.runtime.sendMessage({ action: 'getStatus' });
  render(status.enabled !== false, status.blocked || 0);
  await refreshUpdate();
}

toggle.addEventListener('click', async () => {
  const current = await chrome.runtime.sendMessage({ action: 'getStatus' });
  const next = !(current.enabled !== false);
  const updated = await chrome.runtime.sendMessage({
    action: 'setEnabled',
    enabled: next,
  });
  render(updated.enabled !== false, current.blocked || 0);
});

openOptions.addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
});

updateNow.addEventListener('click', async () => {
  if (!pendingUpdate?.downloadUrl) {
    return;
  }

  updateNow.disabled = true;
  updateNow.textContent = 'Downloading…';

  const result = await chrome.runtime.sendMessage({
    action: 'startUpdate',
    downloadUrl: pendingUpdate.downloadUrl,
  });

  if (result?.ok) {
    updateSteps.hidden = false;
    updateSteps.classList.remove('hidden');
    updateNow.textContent = 'Downloaded';
  } else {
    updateNow.disabled = false;
    updateNow.textContent = 'Get update';
  }
});

updateDismiss.addEventListener('click', async () => {
  if (!pendingUpdate?.version) {
    hideUpdateBanner();
    return;
  }

  await chrome.runtime.sendMessage({
    action: 'dismissUpdate',
    version: pendingUpdate.version,
  });
  hideUpdateBanner();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || (!changes.stillweb_update && !changes.stillweb_update_dismissed)) {
    return;
  }

  refreshUpdate();
});

refresh();
setInterval(refresh, 1500);
