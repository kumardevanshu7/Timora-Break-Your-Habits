import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Strips non-runtime folders from `dist/` so they never bloat the Android APK:
 * - `public/apk/` stays intact for GitHub/Vercel OTA hosting
 * - raw high-res source folders stay untouched for editing while the app uses
 *   optimized 640px assets inside `public/evolution/`
 */
function excludeNonRuntimeDirs() {
  const dirsToStrip = ['apk', 'boy character levels pics', 'girl character levels pics'];
  return {
    name: 'exclude-non-runtime-dirs',
    closeBundle() {
      for (const dir of dirsToStrip) {
        const target = path.resolve(__dirname, 'dist', dir);
        if (fs.existsSync(target)) {
          fs.rmSync(target, { recursive: true, force: true });
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), excludeNonRuntimeDirs()],
  base: './',
  server: {
    port: 5173,
    host: true,
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
});
