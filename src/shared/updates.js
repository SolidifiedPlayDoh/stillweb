export const UPDATE_CONFIG = {
  repo: 'SolidifiedPlayDoh/stillweb',
  assetName: 'stillweb-chrome.zip',
  checkPeriodMinutes: 12 * 60,
};

export const UPDATE_STORAGE_KEY = 'stillweb_update';
export const UPDATE_DISMISSED_KEY = 'stillweb_update_dismissed';

export function normalizeVersion(version) {
  return String(version || '')
    .trim()
    .replace(/^v/i, '');
}

export function parseVersionParts(version) {
  return normalizeVersion(version)
    .split('.')
    .map((part) => Number.parseInt(part, 10) || 0);
}

export function isNewerVersion(latest, current) {
  const next = parseVersionParts(latest);
  const installed = parseVersionParts(current);

  for (let index = 0; index < Math.max(next.length, installed.length); index += 1) {
    const a = next[index] ?? 0;
    const b = installed[index] ?? 0;
    if (a > b) {
      return true;
    }
    if (a < b) {
      return false;
    }
  }

  return false;
}

export async function fetchLatestRelease() {
  const response = await fetch(
    `https://api.github.com/repos/${UPDATE_CONFIG.repo}/releases/latest`,
    {
      headers: { Accept: 'application/vnd.github+json' },
    },
  );

  if (!response.ok) {
    return null;
  }

  const data = await response.json();
  const asset = (data.assets || []).find((entry) => entry.name === UPDATE_CONFIG.assetName);

  if (!asset) {
    return null;
  }

  return {
    version: normalizeVersion(data.tag_name),
    tag: data.tag_name,
    downloadUrl: asset.browser_download_url,
    publishedAt: data.published_at,
  };
}

export async function checkForUpdate(currentVersion) {
  const release = await fetchLatestRelease();

  if (!release) {
    return null;
  }

  const info = {
    ...release,
    available: isNewerVersion(release.version, currentVersion),
    currentVersion: normalizeVersion(currentVersion),
    checkedAt: new Date().toISOString(),
  };

  await chrome.storage.local.set({ [UPDATE_STORAGE_KEY]: info });
  return info;
}

export async function getStoredUpdateInfo() {
  const stored = await chrome.storage.local.get([
    UPDATE_STORAGE_KEY,
    UPDATE_DISMISSED_KEY,
  ]);

  return {
    info: stored[UPDATE_STORAGE_KEY] || null,
    dismissedVersion: stored[UPDATE_DISMISSED_KEY] || null,
  };
}

export function shouldNotify(info, dismissedVersion) {
  return Boolean(
    info?.available && normalizeVersion(info.version) !== normalizeVersion(dismissedVersion),
  );
}
