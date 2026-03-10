const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('scope', {
  connect: (ip) => ipcRenderer.invoke('scope:connect', ip),
  disconnect: () => ipcRenderer.invoke('scope:disconnect'),
  capture: (channels) => ipcRenderer.invoke('scope:capture', channels),
  startStream: (opts) => ipcRenderer.invoke('scope:startStream', opts),
  stopStream: () => ipcRenderer.invoke('scope:stopStream'),
  measure: (channel) => ipcRenderer.invoke('scope:measure', channel),
  setupI2C: (opts) => ipcRenderer.invoke('scope:setupI2C', opts),
  readI2C: () => ipcRenderer.invoke('scope:readI2C'),
  setupOneWire: (opts) => ipcRenderer.invoke('scope:setupOneWire', opts),
  readOneWire: () => ipcRenderer.invoke('scope:readOneWire'),
  setupUART: (opts) => ipcRenderer.invoke('scope:setupUART', opts),
  readUART: () => ipcRenderer.invoke('scope:readUART'),
  setupRS485: (opts) => ipcRenderer.invoke('scope:setupRS485', opts),
  readRS485: () => ipcRenderer.invoke('scope:readRS485'),
  setupSPI: (opts) => ipcRenderer.invoke('scope:setupSPI', opts),
  readSPI: (opts) => ipcRenderer.invoke('scope:readSPI', opts),
  exportFrames: (opts) => ipcRenderer.invoke('scope:exportFrames', opts),
  single: () => ipcRenderer.invoke('scope:single'),
  run: () => ipcRenderer.invoke('scope:run'),
  stop: () => ipcRenderer.invoke('scope:stop'),
  setTrigger: (params) => ipcRenderer.invoke('scope:setTrigger', params),

  onWaveform: (callback) => ipcRenderer.on('scope:waveform', (_, data) => callback(data)),
  onError: (callback) => ipcRenderer.on('scope:error', (_, error) => callback(error)),
  onDisconnect: (callback) => ipcRenderer.on('scope:disconnected', () => callback()),

  removeAll: () => {
    ipcRenderer.removeAllListeners('scope:waveform');
    ipcRenderer.removeAllListeners('scope:error');
    ipcRenderer.removeAllListeners('scope:disconnected');
  }
});
