# StillWeb

**The ad blocker that just works.**

StillWeb is a free, no-account browser extension that blocks ads and trackers using the same filter lists trusted by major blockers (EasyList, EasyPrivacy, and more via [@ghostery/adblocker](https://github.com/ghostery/adblocker)).

- Free forever
- No signup
- Built for Chrome, Edge, Brave, and other Chromium browsers (Manifest V3)

## Download (easy way)

Get the latest build from **[solidified.dev/store/stillweb](https://solidified.dev/store/stillweb)** — one click, no GitHub required.

Or grab a release from [GitHub Releases](https://github.com/SolidifiedPlayDoh/stillweb/releases).

## Install (developer / manual)

1. Run a full build:

```bash
cd stillweb
npm install
npm run build
```

2. Open `chrome://extensions`
3. Enable **Developer mode**
4. Click **Load unpacked**
5. Select the `stillweb` folder (the one containing `manifest.json`)

Reload any open tabs after installing.

## How it works

- **Network blocking** — filter lists are compiled into Chrome `declarativeNetRequest` rules at build time
- **Cosmetic blocking** — hides leftover ad boxes and annoyances on the page itself
- **Toggle** — click the StillWeb icon to turn protection on or off

## Development

```bash
npm run build        # icons + filter rules + bundle
npm run build:rules  # refresh filter engine + DNR rules only
npm run bundle       # rebundle JS only
```

After changing source files, run `npm run bundle` and click **Reload** on the extension card in `chrome://extensions`.

## Credits

Filter parsing and cosmetic engine powered by [Ghostery Adblocker](https://github.com/ghostery/adblocker) (MPL-2.0).

Filter lists maintained by the [EasyList](https://easylist.to/) community and contributors.

## License

StillWeb extension code: GPL-3.0-or-later

Bundled filter engine: MPL-2.0 (Ghostery Adblocker)
