# Oholio Video

A video editor for churches and creators: trim and arrange clips, add titles and captions, color-grade,
auto reframe to vertical, track moving objects, and edit by describing what you want to Claude.
Made by [MJ Designs](https://mjdesigns.media).

**Download (Mac and Windows):** https://mjdesigns-dev.github.io/oholio-video/
**Web version (also for iPhone's Add to Home Screen):** https://mjdesigns-dev.github.io/oholio-video/app/

First-time setup (GitHub Pages, installing, the Claude API key and the iPhone app) is in [SETUP.md](SETUP.md).

## How this project is laid out
- `src/` is the editor's source: `head.html` (page and styles) and the numbered scripts, joined in order.
- `app/` is what runs everywhere. `app/index.html` is built from `src/` with `node tools/build.mjs`;
  the other files there are the icon, the face finder used by auto reframe, and the GIF and MP3 encoders.
- `main.js` and `preload.js` turn it into the desktop app with Electron: your video files play straight from
  where they are on disk, exports use a normal Save dialog, the Claude API key is stored encrypted, and the app
  updates itself from the Releases page.
- `ios/` and `capacitor.config.json` are the iPhone and iPad app (Capacitor). Xcode Cloud builds it and sends it
  to TestFlight; `ios/App/ci_scripts/ci_post_clone.sh` prepares each build.
- `docs/` is the download page. `.github/workflows/pages.yml` publishes it, with the editor at `/app/`.
- `.github/workflows/release.yml` builds the Windows installer and the Mac disk image and publishes them on the
  Releases page whenever the version in `package.json` changes.

## Putting out a new version
1. Make the change in `src/`, then run `node tools/build.mjs` (it also checks the JavaScript for mistakes).
2. Change `"version"` in `package.json` (for example to `1.0.1`). The editor picks up the same number when it's built.
3. Commit and push to `main`.
   - The website and web version update in about a minute.
   - Because `package.json` changed, the desktop build starts by itself (about 10 to 15 minutes). When it finishes,
     installed copies show an Update notice.
   - Because `app/` changed, Xcode Cloud builds a new iPhone version and TestFlight installs it.

## Signing (optional, later)
The desktop builds are unsigned, so Windows and macOS show a one-time warning on first install.
With an Apple Developer ID certificate the Mac app can be signed and notarized, the same way as Oholio Calendar.
