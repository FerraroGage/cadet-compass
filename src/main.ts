import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-500.css';
import '@fontsource/poppins/latin-600.css';
import '@fontsource/poppins/latin-700.css';
import './app.css';
import { mount } from 'svelte';
import App from './App.svelte';
import { onKey, onTap } from './lib/quickKeys';

mount(App, { target: document.getElementById('app')! });
addEventListener('keydown', onKey);
addEventListener('click', onTap);

// A new version's service worker takes over as soon as it installs (autoUpdate), but the open page keeps
// the old code until it reloads. So reload when that happens, and look for a new version whenever the
// app comes back on screen, so a tab left open for days still updates.
if ('serviceWorker' in navigator) {
  if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void navigator.serviceWorker.getRegistration().then((r) => r?.update()).catch(() => {});
  });
}
