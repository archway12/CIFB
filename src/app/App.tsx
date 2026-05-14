import { useState, useEffect } from 'react';
import { ConfigurationPanel } from './components/configuration-panel';
import { DownloadPanel } from './components/download-panel';
import { ElectronWarning } from './components/electron-warning';
import { LoginScreen } from './components/login-screen';
import { LicenseScreen } from './components/license-screen';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { FileImage, Settings, Download } from 'lucide-react';

export default function App() {
  const [koboToken, setKoboToken] = useState('');
  const [koboUrl, setKoboUrl] = useState('https://kf.kobotoolbox.org');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLicensed, setIsLicensed] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Check if running in Electron
  const isElectron = typeof window !== 'undefined' && window.electronAPI;

  // Check authentication and license on mount (only in Electron)
  useEffect(() => {
    if (isElectron) {
      checkAuthAndLicense();
    } else {
      setCheckingAuth(false);
    }
  }, [isElectron]);

  const checkAuthAndLicense = async () => {
    try {
      // Check if user is already logged in
      const sessionResult = await window.electronAPI!.checkSession();
      
      if (sessionResult.active) {
        setIsAuthenticated(true);
        
        // Check license
        const licenseResult = await window.electronAPI!.checkLicense();
        
        if (licenseResult.valid) {
          setIsLicensed(true);
        }
      }
    } catch (err) {
      console.error('Error checking auth/license:', err);
    } finally {
      setCheckingAuth(false);
    }
  };

  // Load configuration on mount (only in Electron, after auth)
  useEffect(() => {
    if (isElectron && isAuthenticated && isLicensed) {
      window.electronAPI!.loadConfig().then((result) => {
        if (result.success && result.config) {
          if (result.config.koboToken) setKoboToken(result.config.koboToken);
          if (result.config.koboUrl) setKoboUrl(result.config.koboUrl);
        }
      });
    }
  }, [isElectron, isAuthenticated, isLicensed]);

  // Save configuration when it changes (only in Electron, after auth)
  useEffect(() => {
    if (isElectron && isAuthenticated && isLicensed && (koboToken || koboUrl !== 'https://kf.kobotoolbox.org')) {
      window.electronAPI!.saveConfig({ koboToken, koboUrl });
    }
  }, [koboToken, koboUrl, isElectron, isAuthenticated, isLicensed]);

  // Show loading screen while checking
  if (isElectron && checkingAuth) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center space-y-4">
          <FileImage className="w-16 h-16 text-indigo-600 mx-auto animate-pulse" />
          <p className="text-lg font-medium">Chargement...</p>
        </div>
      </div>
    );
  }

  // Show login screen if not authenticated (Electron only)
  if (isElectron && !isAuthenticated) {
    return <LoginScreen onLoginSuccess={() => setIsAuthenticated(true)} />;
  }

  // Show license screen if not licensed (Electron only)
  if (isElectron && isAuthenticated && !isLicensed) {
    return <LicenseScreen onLicenseValid={() => setIsLicensed(true)} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <FileImage className="w-12 h-12 text-indigo-600" />
            <h1 className="text-4xl font-bold text-gray-900">
              KoboCollect Photo Downloader
            </h1>
          </div>
          <p className="text-lg text-gray-600">
            Téléchargement automatique des photos avec détection de doublons NPI
          </p>
          <p className="text-sm text-gray-500 mt-2">
            © ARCHWAY SARL 2025 - Logiciel sous licence
          </p>
        </div>

        {/* Main Content */}
        <div className="max-w-6xl mx-auto">
          {/* Electron Warning */}
          <ElectronWarning />
          
          <Tabs defaultValue="config" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="config" className="flex items-center gap-2">
                <Settings className="w-4 h-4" />
                Configuration
              </TabsTrigger>
              <TabsTrigger value="download" className="flex items-center gap-2">
                <Download className="w-4 h-4" />
                Téléchargement
              </TabsTrigger>
            </TabsList>

            <TabsContent value="config">
              <ConfigurationPanel
                koboToken={koboToken}
                setKoboToken={setKoboToken}
                koboUrl={koboUrl}
                setKoboUrl={setKoboUrl}
              />
            </TabsContent>

            <TabsContent value="download">
              <DownloadPanel
                koboToken={koboToken}
                koboUrl={koboUrl}
              />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}