# GTA Salon | Unreal Engine 5.6 for Windows

Walk around the salon in first person. Choose any workstation, style a fictional adult or a couple, and return to the room to see the latest Runway portrait on the entrance wall. The guide can point you toward any of 15 destinations. None has to be completed in sequence.

## Build the Windows game

The Unreal edition is a **source project**. It has not been compiled or playtested in Unreal yet. The room geometry, camera, walking, collision, lights, signs, directory and portrait wall run in UE. The actual styling controls, mirror, galleries and painting use the hosted GTA Salon page in an embedded Chromium panel. The hosted panel offers a rigged WebGL 2 mirror and an illustrated fallback. Check WebGL availability in packaged CEF. The avatar is rendered inside the panel and is separate from the native Unreal scene. The hosted interface requires internet access.

The pre-exported FBX and palette are included. To skip regenerating them, run `BuildSalon.cmd -SkipBlender` with UE and Visual Studio installed.

1. Install Unreal Engine 5.6 with Windows support, Visual Studio 2022 with Game development with C++, a Windows SDK and Blender 4.3 or compatible. Keep the generated project outside cloud-sync conflicts and in a writable folder.
2. Close any running editor copy of this project. In this directory run `BuildSalon.cmd`. It calls Blender, builds the editor target, imports the salon and materials, cooks the room, and packages the Windows game.
3. Open `BuildOutput\Windows\GTASalon.exe` when the build finishes. Keep the entire packaged directory together.

For custom installation paths, use a Windows command prompt in this directory.

```bat
BuildSalon.cmd -UnrealRoot "D:\Epic Games\UE_5.6" -Blender "D:\Blender\blender.exe"
```

| Build option | Result |
| --- | --- |
| `-Mode Play` | Launch a standalone game through Unreal Editor after import |
| `-Mode Editor` | Open the editor after import. Click Play to spawn the room in the blank Entry map |
| `-Mode Assets` | Build editor modules and import the art only |
| `-SkipBlender` | Reuse a matching FBX, material palette and layout already generated in this checkout |
| `-Configuration Development` | Build a Development package for troubleshooting |

The default rebuild regenerates all salon art from the Blender scripts. Save hand-edited assets under different names. A failed import stops the build. Inspect `Saved\Logs` and [the import notes](Tools/README.md) for details.

## Controls

| Action | Keyboard or mouse | Xbox-style controller |
| --- | --- | --- |
| Walk and turn | WASD, mouse or arrows | Left and right sticks |
| Faster walk | Left Shift | Left bumper |
| Open a nearby station | E or left click | A |
| Floor guide | Tab or M, then Up or Down and E | X, then D-pad and A |
| Clear the guide route | Backspace in guide | B in guide |
| Change room lighting | L | Y |
| Toggle help | F1 | View |
| Return to the entrance | Home | |
| Open client briefs or Runway | K or R | |
| Open a nearby station externally | F | |
| Quit from the floor | F12 | Menu |

Use a mouse and keyboard for the station panel. Select **Return to salon** at the top to walk again. Use **Reload** to retry a failed station load. In-game lighting changes affect the room, and the Scene station determines the portrait lighting.

## Persistence and privacy

UE uses a named browser profile and keeps a single panel alive across stations. The in-engine profile and your usual Windows browser are separate. For existing saves in the same default browser, use **F** at a station. Use the studio's backup controls to transfer collections when file dialogs are available. Keep a backup before clearing caches, changing installs or removing application data. Persistence across Windows restarts and embedded file dialogs still need a packaged Windows test.

When you leave an embedded station, the page prepares a 480 × 600 copy of the latest Runway image for the native display. This copy is transient. Moving the original to the Album still requires an explicit action in the studio. The browser fallback cannot send its preview back to UE. Keep private painter codes, backups and signing credentials out of the repository.

## Technical checks

`python Tools/CheckFloor.py` checks the entrance, room bounds, obstacles and each interaction radius against the exported layout on a 10 cm walking grid. `python Tools/ImportSalon.py --check-source` checks the FBX header and exported palette after running Blender. Both checks can run without Unreal. Check the packaged game for orientation, exposure, texture display, input capture, gallery persistence and shader cooking before release.
