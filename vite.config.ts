import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Prevents `public/apk/Timora.apk` from being recursively bundled inside `dist/apk/`
 * (and therefore inside the Android APK's own assets!).
 * `public/apk/` remains intact for Vercel / GitHub Raw OTA hosting.
 */
function excludeApkFromDist() {
  return {
    name: 'exclude-apk-from-dist',
    closeBundle() {
      const distApkDir = path.resolve(__dirname, 'dist', 'apk');
      if (fs.existsSync(distApkDir)) {
        fs.rmSync(distApkDir, { recursive: true, force: true });
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), excludeApkFromDist()],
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
