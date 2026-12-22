# Timora — Break Your Habits 🔥

A calm, pastel horizontal-bar habit breaker built with **React 19 + TypeScript + Tailwind CSS + Capacitor 8 Android**, featuring **19 custom animated bluish-white flame mascots**, **cumulative habit progression**, **Top-5 Overall Level 1 → 10 ladder**, **5 live animated Saiyan aura forms**, and a **production-grade In-App Over-The-Air (OTA) APK updater**.

## Features
- **Clean Pastel Habit Bars** — 36 curated light pastel colors, 24 habit icons, partial progress fills, Archive/Restore, and gentle slip resets.
- **Cumulative Habit Progression (Same Bar Expands)** — `7d → 9d (Lv 1) → 11d (Lv 2) → 17d (Lv 3) → 21d (Lv 4) → 37d (Lv 5) → 43d (Lv 6) → 50d (Super Saiyan ⚡)`.
- **Ascended Form Unlocks** — `50d SSJ 1` • `60d SSJ 2` • `75d SSJ 3` • `90d Blue` • `100d Rosé` (all animated live behind crisp alpha-transparent artwork!).
- **Top-5 Overall Level Algorithm (`Lv 1 → Lv 10`)** — Any 5 active habits reaching `[7, 9, 11, 17, 21, 37, 43, 50, 60, 75]` days clear each level (`d(5) >= T_L`). Clearing Lv 10 transforms the Timora logo into golden Super Saiyan form!
- **4-Act Animated Onboarding** — Curved gradient ribbon line-draw journey + swinging hanging mascot + floating welcome cast.
- **19 Custom Flame Mascots** — Stored in `public/mascot/` with bespoke physics keyframes per pose.
- **Native Android In-App OTA Updater** — Multi-mirror manifest checks, streaming downloads, APK package & version verification, Android 8+ install permission handling, one-time "Just Updated!" dialog, non-blocking floating update popup, and smooth scroll + highlight to Settings.

## Development
```bash
npm install
npm run dev          # Local web preview
npm run build        # Type-check & Vite production bundle
npm run test:ota     # Run OTA controller & manifest parser unit tests
```

## Android APK & OTA Releases
```bash
npx cap sync android
```
To cut and publish a new signed OTA release:
```powershell
.\build-ota.ps1 -VersionName "2.0.1" -Notes "Bug fixes & polish" -Points @("Improved animations", "OTA updater added")
```
This bumps `versionCode` in `android/app/build.gradle`, compiles the APK, updates both `public/apk/version.json` and `apk/version.json` (keeping latest 26 releases), verifies APK signature & `versionCode`, and prints the exact `git add && git commit && git push` command.

## Firebase Setup
- Place your `google-services.json` in `android/app/google-services.json` (package: `com.arigatolabs.timora`).
- Publish `firestore.rules` in Firebase Console → Firestore Database → Rules.
- Add your keystore `SHA-1` & `SHA-256` fingerprints in Project Settings → Your Android app.
