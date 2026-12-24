import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { GlassSurfaceProvider } from './components/liquid-glass/glass-surface';
import { GlassToaster } from './components/liquid-glass/glass-toast';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GlassSurfaceProvider surface="liquid">
      <App />
      <GlassToaster side="top" align="end" aria-label="Notifications" />
    </GlassSurfaceProvider>
  </StrictMode>
);
