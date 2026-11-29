'use strict';
// Never install or activate a new version by force while a game is open.
if ('serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(error => {
      console.warn('SWARMBORN offline setup did not complete:', error);
    });
  }, { once: true });
}
