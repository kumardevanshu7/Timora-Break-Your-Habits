# Always write -Notes and -Points in simple, friendly everyday English (no code/technical jargon).
# Never mention unreleased, hidden, or admin-only preview features until they are publicly live.
param(
  [string]$VersionName = "",
  [string]$Notes = "Bug fixes and improvements.",
  [string[]]$Points = @(),
  [string]$GithubRepo = "kumardevanshu7/Timora-Break-Your-Habits",
  [string]$LiveSiteUrl = "",
  [string]$ApkFilename = "Timora.apk",
  [string]$BuildType = "release"
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Root

$GradleFile = Join-Path $Root "android\app\build.gradle"
$PkgFile = Join-Path $Root "package.json"
$OtaCfgFile = Join-Path $Root "src\config\otaConfig.ts"

# 1. Read and bump versionCode / versionName in android/app/build.gradle
$gradleContent = Get-Content $GradleFile -Raw
if ($gradleContent -notmatch 'versionCode\s+(\d+)') {
  throw "Could not find versionCode in $GradleFile"
}
$oldCode = [int]$matches[1]
$newCode = $oldCode + 1

if ($gradleContent -notmatch 'versionName\s+"([^"]+)"') {
  throw "Could not find versionName in $GradleFile"
}
$oldName = $matches[1]
if ([string]::IsNullOrWhiteSpace($VersionName)) {
  $parts = $oldName.Split('.')
  if ($parts.Length -eq 3) {
    $patch = ([int]$parts[2]) + 1
    $newName = "$($parts[0]).$($parts[1]).$patch"
  } else {
    $newName = "$oldName.1"
  }
} else {
  $newName = $VersionName.Trim()
}

Write-Host "Bumping Timora version: $oldName ($oldCode) -> $newName ($newCode)" -ForegroundColor Cyan

$gradleContent = $gradleContent -replace "versionCode\s+$oldCode", "versionCode $newCode"
$gradleContent = $gradleContent -replace "versionName\s+`"$oldName`"", "versionName `"$newName`""
[System.IO.File]::WriteAllText($GradleFile, $gradleContent, (New-Object System.Text.UTF8Encoding($false)))

# Sync package.json version
$pkgJson = Get-Content $PkgFile -Raw | ConvertFrom-Json
$pkgJson.version = $newName
[System.IO.File]::WriteAllText($PkgFile, ($pkgJson | ConvertTo-Json -Depth 10), (New-Object System.Text.UTF8Encoding($false)))

# Sync src/config/otaConfig.ts baseline version
if (Test-Path $OtaCfgFile) {
  $cfg = Get-Content $OtaCfgFile -Raw
  $cfg = $cfg -replace "currentVersionCode:\s*\d+", "currentVersionCode: $newCode"
  $cfg = $cfg -replace "currentVersionName:\s*'[^']+'", "currentVersionName: '$newName'"
  [System.IO.File]::WriteAllText($OtaCfgFile, $cfg, (New-Object System.Text.UTF8Encoding($false)))
}

# 2. Build Web + Sync Capacitor + Build Android APK
$env:JAVA_HOME = "C:\Program Files\Java\jdk-21"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
# Explicitly opt in to sideload OTA channel (legal.ts defaults fail-safe to 'play')
$env:VITE_DIST_CHANNEL = "sideload"

npm run build
if ($LASTEXITCODE -ne 0) { throw "npm run build failed" }

npx cap sync android
if ($LASTEXITCODE -ne 0) { throw "npx cap sync android failed" }

Push-Location (Join-Path $Root "android")
try {
  $task = if ($BuildType -eq "debug") { "assembleSideloadDebug" } else { "assembleSideloadRelease" }
  .\gradlew.bat $task
  if ($LASTEXITCODE -ne 0) { throw "Gradle $task failed" }
} finally {
  Pop-Location
}

$builtApk = if ($BuildType -eq "debug") {
  Join-Path $Root "android\app\build\outputs\apk\sideload\debug\app-sideload-debug.apk"
} else {
  Join-Path $Root "android\app\build\outputs\apk\sideload\release\app-sideload-release.apk"
}
if (-not (Test-Path $builtApk)) { throw "Built APK not found at $builtApk" }

# 3. Copy APK to root, public/apk/, and apk/
$pubApkDir = Join-Path $Root "public\apk"
$mirApkDir = Join-Path $Root "apk"
New-Item -ItemType Directory -Path $pubApkDir -Force | Out-Null
New-Item -ItemType Directory -Path $mirApkDir -Force | Out-Null

$rootApk = Join-Path $Root $ApkFilename
$pubApk = Join-Path $pubApkDir $ApkFilename
$mirApk = Join-Path $mirApkDir $ApkFilename
Copy-Item $builtApk $rootApk -Force
Copy-Item $builtApk $pubApk -Force
Copy-Item $builtApk $mirApk -Force

# 4. Prepend release entry (keep latest 26) and write UTF-8 JSON (no BOM)
$pubManifest = Join-Path $pubApkDir "version.json"
$mirManifest = Join-Path $mirApkDir "version.json"
$existingReleases = @()
if (Test-Path $pubManifest) {
  $prev = Get-Content $pubManifest -Raw | ConvertFrom-Json
  if ($prev.releases) { $existingReleases = @($prev.releases) }
}

$finalPoints = if ($Points.Count -gt 0) {
  $Points
} else {
  @($Notes)
}

$nowIso = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
$newEntry = [ordered]@{
  versionCode = $newCode
  versionName = $newName
  updatedAt = $nowIso
  points = $finalPoints
}

$allReleases = @($newEntry) + ($existingReleases | Where-Object { [int]$_.versionCode -ne $newCode })
if ($allReleases.Count -gt 26) {
  $allReleases = $allReleases[0..25]
}

$cleanBase = $LiveSiteUrl.Trim().TrimEnd('/')
$apkUrl = if ($cleanBase) {
  "$cleanBase/apk/$ApkFilename"
} else {
  "https://raw.githubusercontent.com/$GithubRepo/main/public/apk/$ApkFilename"
}

$apkSha256 = (Get-FileHash -Algorithm SHA256 -Path $pubApk).Hash.ToLowerInvariant()
$manifestObj = [ordered]@{
  versionCode = $newCode
  versionName = $newName
  apkUrl = $apkUrl
  sha256 = $apkSha256
  notes = $Notes
  updatedAt = $nowIso
  releases = $allReleases
}

$manifestJson = $manifestObj | ConvertTo-Json -Depth 10
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($pubManifest, $manifestJson, $utf8NoBom)
[System.IO.File]::WriteAllText($mirManifest, $manifestJson, $utf8NoBom)
$webPubManifest = Join-Path $Root "website\public\apk\version.json"
if (Test-Path (Split-Path -Parent $webPubManifest)) {
  [System.IO.File]::WriteAllText($webPubManifest, $manifestJson, $utf8NoBom)
}

# 5. Verify APK signing & versionCode using Android SDK build-tools
$buildToolsRoot = Join-Path $env:ANDROID_HOME "build-tools"
$latestBt = Get-ChildItem $buildToolsRoot -Directory | Sort-Object Name -Descending | Select-Object -First 1
if ($latestBt) {
  $apksigner = Join-Path $latestBt.FullName "apksigner.bat"
  $aapt2 = Join-Path $latestBt.FullName "aapt2.exe"
  if (Test-Path $apksigner) {
    Write-Host "`n--- APKSIGNER VERIFY ---" -ForegroundColor Green
    & $apksigner verify --verbose --print-certs $pubApk
  }
  if (Test-Path $aapt2) {
    Write-Host "`n--- AAPT2 BADGING ---" -ForegroundColor Green
    & $aapt2 dump badging $pubApk | Select-String "package: name="
  }
}

Write-Host "`nOTA release ready! Run:" -ForegroundColor Yellow
Write-Host "git add public/apk apk android/app/build.gradle package.json src/config/otaConfig.ts && git commit -m `"release: Timora v$newName ($newCode)`" && git push origin main"
