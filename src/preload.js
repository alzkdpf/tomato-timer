const { contextBridge, ipcRenderer } = require('electron');

// Minimal, safe bridge: no Node APIs are exposed to the renderer.
// Persistence is handled in the renderer with localStorage.
contextBridge.exposeInMainWorld('tomatoTimer', {
  platform: process.platform,
  setWindowTitle: (title) => {
    if (typeof title === 'string') {
      ipcRenderer.send('timer-tick', title);
    }
  },
});
