export const SETTINGS_KEY = 'stillweb_settings';

export const DEFAULT_SETTINGS = {
  enabled: true,
  features: {
    networkBlocking: true,
    cosmeticFiltering: true,
    trackers: true,
    youtube: true,
    annoyances: true,
    socialWidgets: false,
  },
};

export function mergeSettings(partial = {}) {
  return {
    enabled: partial.enabled ?? DEFAULT_SETTINGS.enabled,
    features: {
      ...DEFAULT_SETTINGS.features,
      ...(partial.features || {}),
    },
  };
}

export function isProtectionActive(settings) {
  return settings.enabled !== false;
}

export function isNetworkActive(settings) {
  return isProtectionActive(settings) && settings.features.networkBlocking !== false;
}

export function isCosmeticActive(settings) {
  return isProtectionActive(settings) && settings.features.cosmeticFiltering !== false;
}

export function isFeatureActive(settings, feature) {
  return isProtectionActive(settings) && settings.features[feature] !== false;
}
