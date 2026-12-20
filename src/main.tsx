import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App';
import "virtual:pwa-register";
import { ThemeProvider } from './services/ThemeContext';
import { AudioProvider } from './services/AudioContext';
import { ToastProvider } from './services/ToastContext';
import ErrorBoundary from './components/ui/ErrorBoundary';
import './styles/index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <ToastProvider>
        <ErrorBoundary label="Приложение">
          <AudioProvider>
            <App />
          </AudioProvider>
        </ErrorBoundary>
      </ToastProvider>
    </ThemeProvider>
  </StrictMode>,
);
