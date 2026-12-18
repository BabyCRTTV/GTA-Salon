# Salon asset import

Run the project’s Windows build script for normal builds. The standalone commands below help isolate problems during an art update. Run them from the folder containing `GTASalon.uproject`.

## Before importing

Use Blender to regenerate `SourceArt/Salon.fbx` and `SourceArt/materials.json` together. The checker expects a binary FBX and unique material names containing ASCII letters, numbers and underscores. Material entries contain a name, linear RGB color, metallic, roughness and emission strength. The optional bounds file contains the two corners of the world-space bounding box in Unreal centimetres.

```powershell
python .\Tools\ImportSalon.py --check-source
```

This optional standalone check validates the FBX header, palette and supplied bounds. The editor command below repeats these checks and validates the imported mesh, names, geometry bounds and material parameters.

## Run the Unreal importer

Close the project in the editor first. Compile the GTASalonEditor target for Win64 Development. Set `UE_ROOT` to the Unreal Engine 5.6 installation folder.

```powershell
$editor = Join-Path $env:UE_ROOT 'Engine\Binaries\Win64\UnrealEditor-Cmd.exe'
$project = (Resolve-Path .\GTASalon.uproject).Path
$script = (Resolve-Path .\Tools\ImportSalon.py).Path
$receipt = '.\Saved\SalonImport.ok'
if (Test-Path $receipt) { Remove-Item -LiteralPath $receipt }
& $editor $project -run=pythonscript "-script=`"$script`"" -unattended -nop4 -nullrhi -nosplash -stdout -FullStdOutLogOutput
if ($LASTEXITCODE -ne 0 -or !(Test-Path $receipt)) { throw 'Check Saved\Logs\GTASalon.log for the Python or FBX error.' }
Get-Content $receipt
```

The importer owns the following generated names in `/Game/Salon`. An import replaces geometry and regenerates material graphs and instance values there. Keep hand-edited materials under different names.

| Asset | Purpose |
| --- | --- |
| `SM_Salon` | Combined room, furniture and exterior at the world origin |
| `M_Salon` | Two-sided lit finish with tint, metallic, roughness and glow inputs |
| `MI_*` | One instance per used Blender finish, resolved by the imported slot name |
| `M_Display` | Unlit two-sided screen with a dynamic `Portrait` texture parameter |

The native game supplies collision and lighting. The importer uses the legacy FBX factory, which the project enables through `Interchange.FeatureFlags.Import.FBX=False` in `DefaultEngine.ini`. Blender rotates the joined mesh by −90° about Z, then exports with `axis_forward='Y'` and `axis_up='Z'`. This bakes the original floor plan’s forward direction into +X without introducing a second rotation on the FBX mesh node. Unreal reflects Y for its left-handed coordinates. If validation reports a scale or rotation error, check the original scene transforms and FBX export settings before cooking.

In Play mode, start at the entrance and verify that each station prompt lines up with its furniture. Paint a portrait, close the station menu and inspect the display in the room. Check the receipt and the editor log again after reimporting changed art.
