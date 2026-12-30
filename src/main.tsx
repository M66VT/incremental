import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/jersey-15/latin-400.css';
import { App } from './App';
import './index.css';

const root = document.getElementById('root')!;

function start(): void {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

// Catching up on a night away can take seconds on a slow phone: the title of index.html is painted first
if (document.hidden) start();
else requestAnimationFrame(() => setTimeout(start, 0));

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch(() => {
      // Ignore registration failures in restricted environments
    });
  });
}
