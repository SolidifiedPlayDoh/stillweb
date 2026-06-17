const statusText = document.getElementById('status-text');
const blockedCount = document.getElementById('blocked-count');
const toggle = document.getElementById('toggle');
const openOptions = document.getElementById('open-options');

function render(enabled, blocked) {
  statusText.textContent = enabled ? 'On' : 'Off';
  blockedCount.textContent = String(blocked);
  toggle.classList.toggle('on', enabled);
  toggle.setAttribute('aria-pressed', String(enabled));
}

async function refresh() {
  const status = await chrome.runtime.sendMessage({ action: 'getStatus' });
  render(status.enabled !== false, status.blocked || 0);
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

refresh();
setInterval(refresh, 1500);
