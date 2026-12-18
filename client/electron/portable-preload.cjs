const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  isElectron: true,
  applyPatch: () => ipcRenderer.invoke('apply-patch'),
  downloadPatch: url => ipcRenderer.invoke('download-patch', url),
  openExternal: url => ipcRenderer.invoke('open-web', url)
});

// ErrorBoundary also mounts a root element. Only the working game renders <main>.
window.addEventListener('DOMContentLoaded', () => {
  const root = document.getElementById('root');
  if (!root) return;
  const ready = () => {
    if (!root.querySelector('main')) return;
    observer.disconnect();
    ipcRenderer.send('client-ready');
  };
  const observer = new MutationObserver(ready);
  observer.observe(root, { childList: true, subtree: true });
  ready();
});
