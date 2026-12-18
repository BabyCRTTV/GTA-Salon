# GTA Salon • Ocean Drive

[Enter the 3D salon](https://babycrttv.github.io/GTA-Salon/?v=0.4.0)  ·  [Go straight to styling](https://babycrttv.github.io/GTA-Salon/?station=Character&v=0.4.0)  ·  [Windows web launcher](https://babycrttv.github.io/GTA-Salon/GTA-Salon.exe)  ·  [Unreal 5.6 project](Unreal/README.md)  ·  [Blender scene](Gallery/OceanDrive.blend)

![Desktop game in the 3D salon](Gallery/desktop.jpg)

Build a solo or couple look in a sunset salon. Drop by any station, draw a client brief, experiment in the mirror and hang your latest Runway portrait on the wall. No deadlines, scores or grading. An independent fan project for fictional adults, unaffiliated with Rockstar Games.

## Two ways to explore the salon

The **desktop preview** runs in WebGL 2 on GitHub Pages. The existing Windows launcher opens it in Edge or your default browser. Choose Explore in 3D, then use WASD, mouse drag and E. M opens the floor plan, Shift walks faster, L changes room lighting, H hides the interface, Home returns to the entrance, K opens briefs and R opens the Runway. Press Escape to switch between floor and studio. Use Ctrl+Z and Ctrl+Y to undo and redo styling edits. Gamepads can move around the room.

The **Unreal Engine 5.6 Windows edition** includes C++ gameplay, a Blender model, material importer, a room guide and a live portrait wall. It uses the hosted studio in a Chromium panel. This is an uncompiled project. Native building and testing require a Windows UE installation. Read [Windows setup](Unreal/README.md) and [the Codex handoff](AGENTS.md). The root executable launches the desktop preview.

Both use the same original Blender environment and 15 station locations. In the browser, clicking a station on the floor plan starts a guided walk. Use movement or Escape to interrupt. On a touchscreen drag the left side to walk and the right side to look around.

## Animated mirror

[Watch the fitting room in action](https://babycrttv.github.io/GTA-Salon/Gallery/GTA-Salon-3D-Mirror.mp4) · [Open the mirror](https://babycrttv.github.io/GTA-Salon/?station=Character&v=0.4.0)

- Select 3D and drag the model to turn. Double-click to face forward. With the mirror focused, arrow keys turn and Home resets. Choose Art to see the illustration.
- The camera moves to the face, outfit or nails as you work. Open the focus button to lock a view. Set the final portrait crop separately under Scene. Hold the comparison button for your previous edit.
- Press / or click the magnifier beside Stations to search across the salon. Selecting a result brings the option into focus. Click the option to apply it.
- In Couple mode select A or B. Each character has a separate rig, styling and expression. The scene, weather and portrait framing are shared. The manicure camera follows the active character.
- Breathing, glances, blinking, poses and weather run on this device. System reduced motion disables idle movement and camera easing. The Art mirror is available when WebGL 2 or a model asset is unavailable.

The mirror uses textured game models. Several styles share a mesh. Nail shape is painted on the existing fingers. Clothing can obscure ink and some angles can show intersections around hands, hair or straps. The mirror approximates gestures and uses standing poses for seated or prop-dependent looks. Companions and some theme extras appear only in the painting instructions. Painting uses the styling ticket or local poster compositor, independently of the 3D view.

![Illustrated Art mirror](Gallery/studio.jpg)

## Painting

The public version starts with a local poster compositor. The Art mirror and local posters use original illustrated assets. There are 20 base looks and 16 scenic families. Hair, complexions, clothing colors, some cosmetics, accessories, lighting and weather are approximations. Many cuts share a silhouette. Wardrobes share clothes, poses and expressions are fixed, the widest crop is a bust, and local posters omit pets, nails, tattoos and many accessories. The local result does not render every ticket item.

### AI painting

Choose **Enable AI** in the header or open Settings. Select your private studio code file or paste its contents and press Enable AI. Choose **Paint portrait** to send the styling ticket to the studio Worker. The resulting image goes to the Runway. Check anatomy, lettering and small details before moving a favorite to the Album. The mirror remains a local approximation. Access lasts until you reload. Choose Use local posters to disconnect.

The hosted painter uses Cloudflare Workers AI with FLUX.2 Klein 4B. Requests use the account owner's shared allowance and can incur overages on paid plans. No provider key is required in the client. Keep the studio code private. Only a SHA-256 digest of a randomly generated high-entropy passcode is configured on the Worker as PASS_HASH. The Worker uses an AI binding named AI. No prompt or image is written to a database by the Worker.

For a private deployment see [painter.mjs](native/painter.mjs). Configure your own origin, AI binding and PASS_HASH. Setting a server-only OPENAI_API_KEY opts that deployment into the separately billed OpenAI Images API. The custom URL field accepts an HTTPS painter implementing POST with prompt and size and a raw PNG, JPEG or WebP response. Never put any API key or studio code in public files.

## Data and updates

IndexedDB database gtaSalon.vault holds run, album, looks and history independently on each origin and browser profile. Portraits include their immutable ticket and the original image blob. Send to Album verifies uniqueness by SHA-256, inserts the blob and removes that one Runway item in a single transaction. The Album has no delete or bulk transfer button. Backups merge missing records only. Export in Settings before changing devices, clearing data or uninstalling. Storage can be evicted. No cloud sync.

The studio is PC-first. Keep your original browser profile to access existing work. Each browser and the Unreal panel use separate storage. A service worker caches the studio and visited room assets. The Settings update check applies to the hosted game.

For patches keep the origin, package ID, storage keys and option names stable, preserve older selections, never rebuild saved images, bump the app and version.json together and change the service worker cache name. Check save and restore before deploying to main.

## Development

Serve the root locally with `python -m http.server 8102`. No npm install required. The app requires a secure context or localhost. Run the smoke test with Python Playwright and Chromium installed using `python native/smoke.py` while serving. Use a fresh profile for tests.

Rebuild the Windows browser launcher with `zig cc -target x86_64-windows-gnu -Os -s -Wl,--subsystem,windows native/windows.c native/app.rc -lshell32 -o GTA-Salon.exe` using Zig 0.13.

To rebuild Three.js after code changes, install `three@0.165.0` and `esbuild@0.25.5`, then run `npx esbuild world.js --bundle --minify --outfile=ui/world.min.js`. To refresh the desktop mesh, run the Blender generator and `python Unreal/Tools/WebRoom.py`. Keep cache versions and the packaged chunk list in sw.js aligned with ui/room.json. Third-party font, icon and library licenses are in [ui/licenses.txt](ui/licenses.txt).

### Rebuilding the mirror

The runtime uses [HumanForge v0.9.0](https://github.com/abdulrehman043/humanforge), MakeHuman and MPFB2 assets. See [asset and runtime notices](models/LICENSE.txt). From the root install `npm install --no-save three@0.165.0 humanforge@0.9.0 fflate@0.8.4 esbuild@0.25.5` and run `npx esbuild avatar.js --bundle --minify --outfile=ui/avatar.min.js`. To regenerate the on-demand packs, pass the extracted v0.9.0 assets directory to `python native/pack_people.py path/to/assets/human`. Keep the license file. Bump the model query version in both avatar-core.js and sw.js whenever pack contents change.

With the local server running, `python native/mirror_test.py` exercises WebGL 2, model rotation, styling, inspection, comparison, responsive layout and a floor-to-mirror visit. Set CHROMIUM to a browser executable if needed. The short demo uses fixed-step capture of the running game. Playback is independent of device performance.

## Art

Open [OceanDrive.blend](Gallery/OceanDrive.blend) in Blender 4.3.2 to view the original scene, with cameras on frames 1–5. Render studies below use Blender Cycles with separate showcase lighting.

![Vanity and salon chairs](Gallery/salon-beauty.jpg)

![Clothing and accessory display](Gallery/salon-boutique.jpg)
