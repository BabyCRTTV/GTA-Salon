[CmdletBinding()]
param(
    [string]$UnrealRoot = $env:UE_ROOT,
    [string]$Blender = $env:BLENDER_EXE,
    [ValidateSet('Package','Play','Editor','Assets')][string]$Mode = 'Package',
    [ValidateSet('Development','Shipping')][string]$Configuration = 'Shipping',
    [switch]$SkipBlender
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$Project = Join-Path $Root 'GTASalon.uproject'
$Archive = Join-Path $Root 'BuildOutput'
$Layout = Join-Path $Root 'Content\Salon\world.json'

function Invoke-SalonBuildStep {
    param([string]$Executable, [string[]]$Options)
    if (-not (Test-Path -LiteralPath $Executable -PathType Leaf)) {
        throw "Required program missing at $Executable"
    }
    Write-Host "> $Executable $($Options -join ' ')" -ForegroundColor Magenta
    & $Executable @Options
    if ($LASTEXITCODE -ne 0) { throw "$Executable exited with $LASTEXITCODE" }
}

if (-not $UnrealRoot) {
    $UnrealRoot = Join-Path $env:ProgramFiles 'Epic Games\UE_5.6'
    if (-not (Test-Path -LiteralPath $UnrealRoot)) {
        $Installed = Get-ItemProperty -Path 'HKLM:\SOFTWARE\EpicGames\Unreal Engine\5.6' -ErrorAction SilentlyContinue
        if ($Installed) { $UnrealRoot = $Installed.InstalledDirectory }
    }
}
$Engine = Join-Path $UnrealRoot 'Engine'
$Build = Join-Path $Engine 'Build\BatchFiles\Build.bat'
$RunUAT = Join-Path $Engine 'Build\BatchFiles\RunUAT.bat'
$Editor = Join-Path $Engine 'Binaries\Win64\UnrealEditor.exe'
$Cmd = Join-Path $Engine 'Binaries\Win64\UnrealEditor-Cmd.exe'
if (-not (Test-Path -LiteralPath $Build)) {
    throw 'Unreal 5.6 not found. Pass -UnrealRoot "D:\Epic Games\UE_5.6" or set UE_ROOT.'
}

Push-Location $Root
try {
    if (-not $SkipBlender) {
        if (-not $Blender) {
            $OnPath = Get-Command blender.exe -ErrorAction SilentlyContinue
            if ($OnPath) { $Blender = $OnPath.Source }
            else {
                $Blender = Get-ChildItem -Path "$env:ProgramFiles\Blender Foundation\Blender *\blender.exe" -ErrorAction SilentlyContinue |
                    Sort-Object FullName -Descending | Select-Object -First 1 -ExpandProperty FullName
            }
        }
        if (-not $Blender) { throw 'Pass -Blender "D:\Blender\blender.exe" or set BLENDER_EXE.' }
        Invoke-SalonBuildStep $Blender @('--background','--factory-startup','--python-exit-code','1','--python', (Join-Path $Root 'SourceArt\build_salon.py'))
    }
    foreach ($Need in @('Content\Salon\world.json','SourceArt\Salon.fbx','SourceArt\materials.json')) {
        if (-not (Test-Path -LiteralPath $Need -PathType Leaf)) { throw "Missing Blender output $Need" }
    }
    $World = Get-Content -LiteralPath $Layout -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($World.stations.Count -lt 1 -or $World.spawn.Count -ne 3) { throw 'Invalid world.json' }
    Invoke-SalonBuildStep $Build @('GTASalonEditor','Win64','Development',"-Project=$Project",'-WaitMutex','-NoHotReloadFromIDE')
    $Import = Join-Path $Root 'Tools\ImportSalon.py'
    $Stamp = Join-Path $Root 'Saved\SalonImport.ok'
    if (Test-Path -LiteralPath $Stamp) { Remove-Item -LiteralPath $Stamp -Force }
    Invoke-SalonBuildStep $Cmd @($Project,'-run=pythonscript',"-script=$Import",'-unattended','-nop4','-nullrhi','-nosplash','-stdout','-FullStdOutLogOutput','-ExecCmds=Interchange.FeatureFlags.Import.FBX False')
    if (-not (Test-Path -LiteralPath $Stamp)) { throw 'The asset import did not complete. Check Saved\Logs.' }
    switch ($Mode) {
        'Editor' { Invoke-SalonBuildStep $Editor @($Project) }
        'Play' { Invoke-SalonBuildStep $Editor @($Project,'-game','-windowed','-ResX=1600','-ResY=900') }
        'Package' {
            Invoke-SalonBuildStep $RunUAT @('BuildCookRun',"-project=$Project",'-nop4','-unattended','-utf8output','-platform=Win64',"-clientconfig=$Configuration",'-build','-cook','-map=/Engine/Maps/Entry','-stage','-pak','-archive',"-archivedirectory=$Archive")
            $Exe = Get-ChildItem -LiteralPath $Archive -Recurse -Filter 'GTASalon.exe' | Select-Object -First 1
            if (-not $Exe) { throw 'Build finished without the Windows launcher. Check the Unreal AutomationTool log.' }
            Write-Host "Built $($Exe.FullName)" -ForegroundColor Green
        }
        'Assets' { Write-Host 'Salon assets imported successfully.' -ForegroundColor Green }
    }
} finally {
    Pop-Location
}
