'use strict';
(() => {
  // Native WKWebView keeps its own storage and sharing bridge.
  if (location.protocol === 'file:' || window.webkit?.messageHandlers?.maineiSave) return;
  if ('serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(reg => {
        const notify = () => {
          if (!reg.waiting || !navigator.serviceWorker.controller) return;
          if (document.getElementById('pwaUpdateNotice')) return;
          const box = document.createElement('div');
          box.id = 'pwaUpdateNotice'; box.className = 'panel';
          box.style.cssText = 'max-width:920px;margin:8px auto;padding:12px;';
          box.textContent = 'MainEi-Update verfügbar. Speichere offene Eingaben und schließe die Web-App (und andere MainEi-Tabs) vollständig. Beim nächsten Start wird die neue Version geladen.';
          document.getElementById('main').before(box);
        };
        notify();
        reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', notify));
      }).catch(e => console.warn('Offline-Cache nicht verfügbar', e));
    });
  }
  // iOS share sheet for PDFs and backups, with original download fallback.
  const original = window.exportFile;
  if (typeof original === 'function' && typeof navigator.share === 'function') {
    window.exportFile = function(name, content, type, base64 = false) {
      try {
        const bytes = base64 ? Uint8Array.from(atob(content), c => c.charCodeAt(0)) : content;
        const file = new File([bytes], name, {type});
        if (navigator.canShare?.({files:[file]})) {
          navigator.share({files:[file],title:name}).catch(e => {
            if (e.name !== 'AbortError') original(name,content,type,base64);
          });
          return;
        }
      } catch(e) { /* fallback */ }
      return original(name,content,type,base64);
    };
  }
})();
