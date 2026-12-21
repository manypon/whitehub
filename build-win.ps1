param([switch]$Installer)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$version = (Get-Content package.json -Raw | ConvertFrom-Json).devDependencies.electron
$productVersion = (Get-Content release-version.json -Raw | ConvertFrom-Json).version
if ($productVersion -notmatch '^\d+\.\d+\.\d+\.\d+$') { throw 'Invalid release version' }
$asset = "electron-v$version-win32-x64.zip"
$base = "https://github.com/electron/electron/releases/download/v$version"
$work = Join-Path $env:TEMP ("WhiteHub-Build-" + [Guid]::NewGuid().ToString())
$dest = Join-Path $work "WhiteHub"
New-Item -ItemType Directory -Path $work | Out-Null
try {
  Invoke-WebRequest "$base/$asset" -OutFile (Join-Path $work $asset)
  Invoke-WebRequest "$base/SHASUMS256.txt" -OutFile (Join-Path $work "SHASUMS256.txt")
  $line = Get-Content (Join-Path $work "SHASUMS256.txt") | Where-Object { $_ -match ("\*" + [regex]::Escape($asset) + "$") }
  if (-not $line) { throw "Electron checksum not found" }
  $expected = ($line -split '\s+')[0].ToLowerInvariant()
  $actual = (Get-FileHash (Join-Path $work $asset) -Algorithm SHA256).Hash.ToLowerInvariant()
  if ($actual -ne $expected) { throw "Electron checksum failed" }
  Expand-Archive -Path (Join-Path $work $asset) -DestinationPath $dest
  Rename-Item (Join-Path $dest "electron.exe") "WhiteHub.exe"
  $appPath = Join-Path $dest 'resources\app'
  New-Item -ItemType Directory -Path $appPath | Out-Null
  foreach ($name in @("main.js","preload.js","store.js","package.json","release-version.json","renderer","lib","assets")) { Copy-Item (Join-Path $PSScriptRoot $name) -Destination $appPath -Recurse }
  Copy-Item (Join-Path $PSScriptRoot "README.md") $dest
  $output = Join-Path $PSScriptRoot "WhiteHub-$productVersion-Windows-x64.zip"
  Compress-Archive -Path $dest -DestinationPath $output -Force
  Write-Host "Built: $output"
  if ($Installer) {
    $compiler = Get-Command ISCC.exe -ErrorAction SilentlyContinue
    $iscc = if ($compiler) { $compiler.Source } else { Join-Path ${env:ProgramFiles(x86)} 'Inno Setup 6\ISCC.exe' }
    if (-not (Test-Path $iscc)) { throw 'Inno Setup 6 is required to build the installer.' }
    $installerScript = Join-Path $PSScriptRoot 'installer\WhiteHub.iss'
    & $iscc "/DProductVersion=$productVersion" "/DSourceDir=$dest" "/DOutputFolder=$PSScriptRoot" $installerScript
    if ($LASTEXITCODE -ne 0) { throw 'Inno Setup compilation failed.' }
    $setup = Join-Path $PSScriptRoot "WhiteHub-$productVersion-Setup-x64.exe"
    if (-not (Test-Path $setup)) { throw 'Expected installer is missing.' }
    Write-Host "Built installer: $setup"
  }
} finally { Remove-Item $work -Recurse -Force -ErrorAction SilentlyContinue }
