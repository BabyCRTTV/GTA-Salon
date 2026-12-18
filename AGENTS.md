# GTA Salon • Windows handoff

## First native milestone

Start in Unreal/README.md. The native project targets Unreal Engine 5.6 and Windows x64. It has passed source and data checks only. The browser preview runs separately using Three.js. Do not count preview tests as a native build.

1. Inspect the checkout and machine for UE 5.6, the Win64 MSVC build tools, and Windows SDK. Work on the existing branch or a new development branch without overwriting local edits.
2. Run `python Unreal/Tools/CheckFloor.py` and `python Unreal/Tools/ImportSalon.py --check-source`. The committed FBX and palette can be used immediately. In a Windows Command Prompt run `Unreal\BuildSalon.cmd -SkipBlender -Mode Play` to compile editor modules, generate native assets and play. For a full rebuild from the Blender generators use Blender 4.3.2 and omit -SkipBlender.
3. Fix any C++ or Unreal Python errors against the installed SDK. Inspect exposure, material and room scale, Game Mode, walk collisions, directional prompts, and the signs over Character and Outfit. Verify controls on keyboard, mouse and controller. Check the CEF widget and the embedded profile after a complete process restart. Test local paint and latest Runway wall display first. Do not use live AI for unattended tests.
4. Run `Unreal\BuildSalon.cmd -SkipBlender`. Test the cooked Shipping build including shader cooking, station transitions and save persistence. Package the entire BuildOutput/Windows directory together. Do not substitute the root web launcher as a native build. Confirm before publishing new binaries.

## Source of truth

- Blender art generators live under Unreal/SourceArt. Gallery/OceanDrive.blend is the editable, lit showcase, with cameras on frames 1 through 5. The generators make the runtime FBX and GLB. Hand edits to the showcase do not propagate automatically.
- Unreal/Content/Salon/world.json contains positions and collision bounds in Unreal centimetres. Update both runtimes together. The hosted mirror uses separate HumanForge rigs in WebGL 2 with an illustrated fallback. Follow README.md to rebuild avatar.js and preserve the asset licenses. Test both preview modes and the native CEF fallback. Run native/mirror_test.py and native/smoke.py from clean profiles.
- The studio URL must keep supporting ?station=<id>&from=unreal and window.salonVisit(id). Do not expand the UE page binding beyond the limited wall preview. The existing web game must continue to function independently.
- Maintain gtaSalon.vault version 1, gtaSalon.draft, historic option strings and backup compatibility. Do not alter existing portrait bytes, purge Album or automatically add anything to it. Preserve separate couple styling and shared scene state. Keep the game relaxed with no scoring, timers, random outfit generator or auto-favorites.
- Never include the painter passcode, credentials, backups, private signing files, local player data or machine paths in commits.

