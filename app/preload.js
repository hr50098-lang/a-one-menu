// A-ONE program: the few things the pages are allowed to ask the program itself.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('AONE', {
  version: () => ipcRenderer.invoke('update').then(r => r.version).catch(() => ''),
  cfg: () => ipcRenderer.invoke('cfg'),
  saveCfg: o => ipcRenderer.invoke('savecfg', o),
  exportAll: () => ipcRenderer.invoke('export'),
  importAll: () => ipcRenderer.invoke('import'),
  syncNow: () => ipcRenderer.invoke('sync'),
  checkUpdate: () => ipcRenderer.invoke('update'),
  openApp: () => ipcRenderer.invoke('openapp'),
  demoReset: () => ipcRenderer.invoke('demoreset'),
});
