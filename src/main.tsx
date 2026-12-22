import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { StatusBar, Style } from '@capacitor/status-bar';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

// Configure clean light status bar when running inside Android APK
StatusBar.setStyle({ style: Style.Light }).catch(() => {});
StatusBar.setBackgroundColor({ color: '#FFFFFF' }).catch(() => {});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
