import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.arigatolabs.timora',
  appName: 'Timora - Break Your Habits',
  webDir: 'dist',
  backgroundColor: '#F7F6F2',
  plugins: {
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#FFFFFF',
      overlaysWebView: false,
    },
    GoogleAuth: {
      scopes: ['profile', 'email'],
      serverClientId: '328249264006-63m502a20hmgt7feq1v06lbj7qbf3u26.apps.googleusercontent.com',
      clientId: '328249264006-63m502a20hmgt7feq1v06lbj7qbf3u26.apps.googleusercontent.com',
      forceCodeForRefreshToken: true,
    },
  },
};

export default config;