# GTA Salon • Sunset Studio

[Play in your browser](https://babycrttv.github.io/GTA-Salon/) · [Android APK](https://babycrttv.github.io/GTA-Salon/GTA-Salon.apk) · [Windows x64](https://babycrttv.github.io/GTA-Salon/GTA-Salon.exe)

An independent, unofficial styling toy for fictional adults. No affiliation with Rockstar Games. Choose a model and complexion, visit stations in any order, then paint a portrait for the Runway. Use Client briefs for optional ideas.

## Two render paths

The public version starts with a local poster compositor. The soft mirror and local posters use original illustrated assets. There are 20 base looks and 16 scenic families. Hair, complexions, clothing colors, some cosmetics, accessories, lighting and weather are approximations. Many cuts share a silhouette. Wardrobes share clothes, poses and expressions are fixed, the widest crop is a bust, and local posters omit pets, nails, tattoos and many accessories. The local result does not render every ticket item.

### AI painting in 0.2.0

Choose **Enable AI painter** under the mirror or open Settings. Select your private studio code file or paste its contents and press Enable AI. Choose **Paint portrait** to send the styling ticket to the studio Worker. The resulting image goes to the Runway. Check anatomy, lettering and small details before moving a favorite to the Album. The mirror remains a local approximation. Access lasts until you reload. Choose Use local posters to disconnect.

The hosted painter uses Cloudflare Workers AI with FLUX.2 Klein 4B. Requests use the account owner's shared allowance and can incur overages on paid plans. No provider key is required in the client. Keep the studio code private. Only a SHA-256 digest of a randomly generated high-entropy passcode is configured on the Worker as PASS_HASH. The Worker uses an AI binding named AI. No prompt or image is written to a database by the Worker.

For a private deployment see [painter.mjs](native/painter.mjs). Configure your own origin, AI binding and PASS_HASH. Setting a server-only OPENAI_API_KEY opts that deployment into the separately billed OpenAI Images API. The custom URL field accepts an HTTPS painter implementing POST with prompt and size and a raw PNG, JPEG or WebP response. Never put any API key or studio code in public files.

## Data and updates

IndexedDB database gtaSalon.vault holds run, album, looks and history independently on each origin and browser profile. Portraits include their immutable ticket and the original image blob. Send to Album verifies uniqueness by SHA-256, inserts the blob and removes that one Runway item in a single transaction. The Album has no delete or bulk transfer button. Backups merge missing records only. Export in Settings before changing devices, clearing data or uninstalling. Storage can be evicted. No cloud sync.

Android 8+ uses a dedicated WebView with current Android System WebView required. The unsigned Windows executable starts Edge app mode or falls back to the default browser. Both load the Pages game and need internet for first use. Settings checks for web patches. A service worker caches the studio for repeat visits where supported. The wrappers do not replace native binaries automatically.

For patches keep the origin, package ID, storage keys and option names stable, preserve older selections, never rebuild saved images, bump the app and version.json together and change the service worker cache name. Check save and restore before deploying to main.

## Development

Serve the root locally with `python -m http.server 8102`. No npm install required. The app requires a secure context or localhost. Run the smoke test with Python Playwright and Chromium installed using `python native/smoke.py` while serving. Use a fresh profile for tests.

Build Windows from the root with `zig cc -target x86_64-windows-gnu -Os -s -Wl,--subsystem,windows native/windows.c native/app.rc -lshell32 -o GTA-Salon.exe` using Zig 0.13. For Android compile native/Studio.java against API 35, convert classes with d8, package native/AndroidManifest.xml with icon.png at res/drawable/icon.png, add classes.dex, zipalign and sign with apksigner. Keep the original signing key private for all future updates. Never commit signing material.
