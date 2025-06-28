import React from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import AppWithContext from './App';
import * as serviceWorker from './serviceWorker';
import { PopupProvider } from './context/PopupContext';
import { UserProvider } from './context/UserContext';
import { BrowserRouter } from 'react-router-dom';
import { initializeApiClient } from './components/hooks-personaliser/apiClient';

// Global error handler for ResizeObserver
const handleGlobalErrors = () => {
  const originalConsoleError = console.error;
  const originalWindowError = window.onerror;
  
  console.error = (...args) => {
    if (args.some(arg => typeof arg === 'string' && arg.includes('ResizeObserver'))) {
      return;
    }
    originalConsoleError.apply(console, args);
  };

  window.onerror = function(message, source, lineno, colno, error) {
    if (typeof message === 'string' && message.includes('ResizeObserver')) {
      return true;
    }
    if (originalWindowError) {
      return originalWindowError.apply(this, arguments);
    }
    return false;
  };

  window.addEventListener('error', (e) => {
    if (e.message && e.message.includes('ResizeObserver')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return false;
    }
  });
};

// Initialize error handling
handleGlobalErrors();

const container = document.getElementById('root');
const root = createRoot(container);

// Initialize the app
const initApp = async () => {
  try {
    // Initialize API client with temporary logout
    await initializeApiClient();

    root.render(
      <React.StrictMode>
        <BrowserRouter>
          <UserProvider>
            <PopupProvider>
              <AppWithContext />
            </PopupProvider>
          </UserProvider>
        </BrowserRouter>
      </React.StrictMode>
    );
  } catch (error) {
    console.error("Failed to initialize app:", error);
    // Render error state
    root.render(
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <h1>Application Initialization Failed</h1>
        <p>We couldn't start the application. Please try refreshing the page.</p>
        <p>If the problem persists, contact support.</p>
        <button onClick={() => window.location.reload()}>Refresh Page</button>
      </div>
    );
  }
};

initApp();

serviceWorker.unregister();