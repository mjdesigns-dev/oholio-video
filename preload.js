'use strict';
const { contextBridge, ipcRenderer, webUtils } = require('electron');
const info = ipcRenderer.sendSync('desk-info');
contextBridge.exposeInMainWorld('oholioDesktop', {
  version: info.version,
  platform: info.platform,
  downloadPage: info.downloadPage,
  // Where a picked or dropped file lives on disk, so big videos are played in place instead of copied.
  pathFor: file => { try { return webUtils.getPathForFile(file) || ''; } catch (e) { return ''; } },
  mediaExists: p => ipcRenderer.invoke('media-exists', String(p)),
  saveFile: (name, data) => ipcRenderer.invoke('save-file', String(name), data),
  getSecret: k => ipcRenderer.invoke('secret-get', String(k)),
  setSecret: (k, v) => ipcRenderer.invoke('secret-set', String(k), String(v || '')),
  claudeRequest: (body, key) => ipcRenderer.invoke('claude-request', String(body), String(key)),
  openaiCheck: key => ipcRenderer.invoke('openai-check', String(key)),
  openaiTranscribe: (bytes, key, lang, hint) => ipcRenderer.invoke('openai-transcribe', bytes, String(key), String(lang || ''), String(hint || '')),
  checkForUpdates: manual => ipcRenderer.send('check-updates', !!manual),
  installUpdate: () => ipcRenderer.send('install-update'),
  openExternal: url => ipcRenderer.send('open-external', String(url)),
  onUpdate: cb => { ipcRenderer.on('update', (e, u) => cb(u)); }
});
