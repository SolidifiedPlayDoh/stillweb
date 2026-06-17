export const ANNOYANCES_CSS = `
  [class*="cookie" i][class*="banner" i],
  [class*="cookie" i][class*="consent" i],
  [id*="cookie" i][class*="banner" i],
  [class*="gdpr" i],
  [class*="newsletter" i][class*="popup" i],
  [class*="subscribe" i][class*="modal" i],
  .fc-consent-root,
  #onetrust-banner-sdk,
  #CybotCookiebotDialog,
  .snigel-cmp-framework,
  .qc-cmp2-container,
  #sp-cc,
  .truste_overlay,
  .cc-window,
  .cookie-notice,
  .cookie-banner,
  #cookiescript_injected,
  #didomi-host,
  .osano-cm-window {
    display: none !important;
    visibility: hidden !important;
    pointer-events: none !important;
  }
`;

export const SOCIAL_WIDGETS_CSS = `
  iframe[src*="facebook.com/plugins" i],
  iframe[src*="platform.twitter.com" i],
  iframe[src*="linkedin.com/embed" i],
  .fb-like,
  .fb-share-button,
  .twitter-share-button,
  .twitter-tweet,
  .reddit-share,
  .social-share,
  [class*="share-buttons" i],
  [class*="social-widget" i] {
    display: none !important;
    visibility: hidden !important;
  }
`;

export const TRACKER_WIDGETS_CSS = `
  img[src*="facebook.com/tr" i],
  img[src*="doubleclick.net" i],
  img[src*="google-analytics.com" i],
  img[width="1"][height="1"],
  iframe[src*="googletagmanager.com" i] {
    display: none !important;
    visibility: hidden !important;
  }
`;

export const YOUTUBE_CSS = `
  ytd-display-ad-renderer,
  ytd-promoted-sparkles-web-renderer,
  ytd-ad-slot-renderer,
  ytd-banner-promo-renderer,
  ytd-in-feed-ad-layout-renderer,
  ytd-search-pyv-renderer,
  ytd-compact-promoted-video-renderer,
  ytd-promoted-video-renderer,
  ytd-promoted-sparkles-text-search-renderer,
  ytd-action-companion-ad-renderer,
  ytd-carousel-ad-renderer,
  yt-mealbar-promo-renderer,
  ytd-compact-promoted-item-renderer,
  ytd-brand-video-singleton-renderer,
  ytd-video-masthead-ad-v3-renderer,
  ytd-shorts-landscape-shot-player-overlay-renderer,
  .ytd-display-ad-renderer,
  #masthead-ad,
  #player-ads,
  .ytp-ad-module,
  .ytp-ad-overlay-slot,
  .ytp-ad-overlay-container,
  .ytp-ad-text-overlay,
  .ytp-ad-image-overlay,
  .ytp-ad-player-overlay,
  .ytp-ad-player-overlay-instream-info,
  .ytp-ad-action-interstitial,
  .ytp-ad-preview-container,
  .ytp-ad-text,
  .ytp-ad-badge,
  .ytp-ad-progress,
  .video-ads,
  .ad-container,
  .ad-showing .ad-interrupting,
  #offer-module,
  ytd-rich-item-renderer:has(ytd-ad-slot-renderer),
  ytd-rich-item-renderer:has(ytd-display-ad-renderer),
  ytd-rich-item-renderer:has(ytd-promoted-sparkles-web-renderer),
  ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-ads"] {
    display: none !important;
    visibility: hidden !important;
    opacity: 0 !important;
    pointer-events: none !important;
    height: 0 !important;
    max-height: 0 !important;
    overflow: hidden !important;
  }

  .ad-showing video,
  .ad-interrupting video {
    opacity: 0 !important;
  }
`;
