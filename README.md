# GTA Salon • Sunset Studio

[Play in your browser](https://babycrttv.github.io/GTA-Salon/) · [Android APK](https://babycrttv.github.io/GTA-Salon/GTA-Salon.apk) · [Windows x64](https://babycrttv.github.io/GTA-Salon/GTA-Salon.exe)

An independent, unofficial styling toy for fictional adults. No affiliation with Rockstar Games. Choose a model and complexion, visit stations in any order, then paint a portrait for the Runway. Use Client briefs for optional ideas.

## Two render paths

The public version starts with a local poster compositor. The soft mirror and local posters use original illustrated assets. There are 20 base looks and 16 scenic families. Hair, complexions, clothing colors, some cosmetics, accessories, lighting and weather are approximations. Many cuts share a silhouette. Wardrobes share clothes, poses and expressions are fixed, the widest crop is a bust, and local posters omit pets, nails, tattoos and many accessories. The local result does not render every ticket item.

**For complete directions** open Ticket, copy the prompt to your preferred image painter and import the finished image while the selections are still in place. For one-button custom painting, connect a private HTTPS endpoint in Settings. Generated details, lettering and anatomy can vary. Review before moving to the Album.

### Optional private painter

The sample [Worker](native/painter.mjs) calls the OpenAI Images API. It is not deployed or funded by this project. It requires an API account with model access and incurs usage charges. To use your own Worker, create one in Cloudflare, paste the module, configure secret bindings OPENAI_API_KEY and SALON_PASS (a new long random passcode), optionally set IMAGE_MODEL, set spending and rate limits, then deploy. Enter the Worker URL and the separate passcode in Studio settings. The passcode is kept in memory until reload. Never put provider keys in this repo, site or game. Keep the passcode private. The service receives prompts only. The default allowed origin is https://babycrttv.github.io.

Alternatively implement POST with JSON fields prompt and size, returning image/png, image/jpeg or image/webp bytes. Support CORS preflight. When the service fails the game retains selections.

## Data and updates

IndexedDB database gtaSalon.vault holds run, album, looks and history independently on each origin and browser profile. Portraits include their immutable ticket and the original image blob. Send to Album verifies uniqueness by SHA-256, inserts the blob and removes that one Runway item in a single transaction. The Album has no delete or bulk transfer button. Backups merge missing records only. Export in Settings before changing devices, clearing data or uninstalling. Storage can be evicted. No cloud sync.

Android 8+ uses a dedicated WebView with current Android System WebView required. The unsigned Windows executable starts Edge app mode or falls back to the default browser. Both load the Pages game and need internet for first use. Settings checks for web patches. A service worker caches the studio for repeat visits where supported. The wrappers do not replace native binaries automatically.

For patches keep the origin, package ID, storage keys and option names stable, preserve older selections, never rebuild saved images, bump the app and version.json together and change the service worker cache name. Check save and restore before deploying to main.

## Development

Serve the root locally with `python -m http.server 8102`. No npm install required. The app requires a secure context or localhost. Run the smoke test with Python Playwright and Chromium installed using `python native/smoke.py` while serving. Use a fresh profile for tests.

Build Windows from the root with `zig cc -target x86_64-windows-gnu -Os -s -Wl,--subsystem,windows native/windows.c native/app.rc -lshell32 -o GTA-Salon.exe` using Zig 0.13. For Android compile native/Studio.java against API 35, convert classes with d8, package native/AndroidManifest.xml with icon.png at res/drawable/icon.png, add classes.dex, zipalign and sign with apksigner. Keep the original signing key private for all future updates. Never commit signing material.
