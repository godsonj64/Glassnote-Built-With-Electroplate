const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('notesAPI', {
  getAll: () => ipcRenderer.invoke('notes:getAll'),
  getById: (id) => ipcRenderer.invoke('notes:getById', id),
  save: (note) => ipcRenderer.invoke('notes:save', note),
  delete: (id) => ipcRenderer.invoke('notes:delete', id),
  search: (query) => ipcRenderer.invoke('notes:search', query),
  exportJSON: () => ipcRenderer.invoke('notes:exportJSON'),
  importJSON: () => ipcRenderer.invoke('notes:importJSON'),
  resetDemo: () => ipcRenderer.invoke('notes:resetDemo'),
  // Window controls
  minimize: () => ipcRenderer.invoke('window:minimize'),
  maximize: () => ipcRenderer.invoke('window:maximize'),
  close: () => ipcRenderer.invoke('window:close'),
  isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
  onMaximizeChange: (callback) => {
    ipcRenderer.on('window:maximize-changed', (event, isMaximized) => callback(isMaximized));
  },
});
