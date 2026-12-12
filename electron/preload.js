// Bridge between the window and the updater in main.js.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("acDesktop", {
  portable: !!process.env.PORTABLE_EXECUTABLE_DIR,
  check: () => ipcRenderer.send("upd:check"),
  install: () => ipcRenderer.send("upd:install"),
  onStatus: cb => ipcRenderer.on("upd:status", (_e, s) => cb(s))
});
