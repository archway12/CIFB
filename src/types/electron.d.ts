export interface ElectronAPI {
  saveConfig: (config: any) => Promise<{ success: boolean; error?: string }>;
  loadConfig: () => Promise<{ success: boolean; config?: any; error?: string }>;
  testKobo: (params: { koboToken: string; koboUrl: string }) => Promise<{ 
    success: boolean; 
    message?: string; 
    assetsCount?: number; 
    error?: string 
  }>;
  getForms: (params: { koboToken: string; koboUrl: string }) => Promise<{ 
    success: boolean; 
    forms?: any[]; 
    error?: string 
  }>;
  getSubmissions: (params: { koboToken: string; koboUrl: string; formUid: string }) => Promise<{ 
    success: boolean; 
    submissions?: any[]; 
    error?: string 
  }>;
  fetchKoboData: (koboUrl: string, formId: string, koboToken: string) => Promise<{
    success: boolean;
    data?: any[];
    error?: string;
  }>;
  generateZip: (params: { koboToken: string; koboUrl: string; formUid: string }) => Promise<{ 
    success: boolean; 
    photosDownloaded?: number; 
    npiFolders?: number; 
    filePath?: string; 
    error?: string 
  }>;
  generateZipWithOptions: (params: any) => Promise<{ 
    success: boolean; 
    photosDownloaded?: number; 
    npiFolders?: number; 
    filePath?: string; 
    error?: string 
  }>;
  generateWordDocuments: (params: any) => Promise<{ 
    success: boolean; 
    filesGenerated?: number; 
    fileName?: string; 
    filePath?: string; 
    error?: string 
  }>;
  
  // Authentication
  login: (username: string, password: string) => Promise<{
    success: boolean;
    user?: { username: string; role: string; lastLogin?: string };
    sessionToken?: string;
    message?: string;
  }>;
  checkSession: () => Promise<{
    success: boolean;
    active: boolean;
    user?: { username: string; role: string; lastLogin?: string };
  }>;
  logout: () => Promise<{ success: boolean }>;
  changePassword: (username: string, oldPassword: string, newPassword: string) => Promise<{
    success: boolean;
    message: string;
  }>;
  
  // License Management
  getMachineId: () => Promise<{
    success: boolean;
    machineId?: string;
    error?: string;
  }>;
  checkLicense: () => Promise<{
    success: boolean;
    valid: boolean;
    machineId?: string;
    expirationDate?: Date;
    daysRemaining?: number;
    reason?: string;
    error?: string;
  }>;
  activateLicense: (licenseKey: string) => Promise<{
    success: boolean;
    valid: boolean;
    message?: string;
    expirationDate?: Date;
    daysRemaining?: number;
  }>;
  deactivateLicense: () => Promise<{
    success: boolean;
    message?: string;
  }>;
  
  onZipProgress: (callback: (data: { current: number; total: number; message: string }) => void) => void;
  removeZipProgressListener: () => void;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}