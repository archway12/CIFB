const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Configuration
  saveConfig: (config) => ipcRenderer.invoke('save-config', config),
  loadConfig: () => ipcRenderer.invoke('load-config'),

  // KoboCollect API
  testKobo: (params) => ipcRenderer.invoke('test-kobo', params),
  getForms: (params) => ipcRenderer.invoke('get-forms', params),
  getSubmissions: (params) => ipcRenderer.invoke('get-submissions', params),
  fetchKoboData: (koboUrl, formId, koboToken) => ipcRenderer.invoke('fetch-kobo-data', { koboUrl, formId, koboToken }),
  generateZip: (params) => ipcRenderer.invoke('generate-zip', params),
  generateZipWithOptions: (params) => ipcRenderer.invoke('generate-zip-with-options', params),
  generateWordDocuments: (params) => ipcRenderer.invoke('generate-word-documents', params),

  // Authentication
  login: (username, password) => ipcRenderer.invoke('login', username, password),
  checkSession: () => ipcRenderer.invoke('check-session'),
  logout: () => ipcRenderer.invoke('logout'),
  changePassword: (username, oldPassword, newPassword) => ipcRenderer.invoke('change-password', username, oldPassword, newPassword),

  // License Management
  getMachineId: () => ipcRenderer.invoke('get-machine-id'),
  checkLicense: () => ipcRenderer.invoke('check-license'),
  activateLicense: (licenseKey) => ipcRenderer.invoke('activate-license', licenseKey),
  deactivateLicense: () => ipcRenderer.invoke('deactivate-license'),

  // Progress updates
  onZipProgress: (callback) => {
    ipcRenderer.on('zip-progress', (event, data) => callback(data));
  },

  // Remove listener
  removeZipProgressListener: () => {
    ipcRenderer.removeAllListeners('zip-progress');
  }
});