import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Label } from './ui/label';
import { Alert, AlertDescription } from './ui/alert';
import { Badge } from './ui/badge';
import { Key, Copy, CheckCircle, AlertCircle, Shield, Monitor } from 'lucide-react';
import { toast } from 'sonner';

interface LicenseScreenProps {
  onLicenseValid: () => void;
}

export function LicenseScreen({ onLicenseValid }: LicenseScreenProps) {
  const [licenseKey, setLicenseKey] = useState('');
  const [machineId, setMachineId] = useState('');
  const [licenseStatus, setLicenseStatus] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    checkLicense();
  }, []);

  const checkLicense = async () => {
    setChecking(true);
    try {
      const result = await window.electronAPI.checkLicense();
      
      setMachineId(result.machineId);
      
      if (result.valid) {
        setLicenseStatus(result);
        // Si la licence est valide, passer directement à l'application
        onLicenseValid();
      } else {
        setLicenseStatus(result);
      }
    } catch (err) {
      console.error('License check error:', err);
      setLicenseStatus({
        valid: false,
        reason: 'Erreur lors de la vérification de la licence'
      });
    } finally {
      setChecking(false);
    }
  };

  const handleActivate = async () => {
    if (!licenseKey.trim()) {
      toast.error('Veuillez entrer une clé de licence');
      return;
    }

    setLoading(true);

    try {
      const result = await window.electronAPI.activateLicense(licenseKey);
      
      if (result.success) {
        toast.success('Licence activée avec succès !');
        setLicenseStatus(result);
        setTimeout(() => {
          onLicenseValid();
        }, 1000);
      } else {
        toast.error(result.message || 'Échec de l\'activation');
        setLicenseStatus(result);
      }
    } catch (err) {
      toast.error('Erreur lors de l\'activation');
      console.error('Activation error:', err);
    } finally {
      setLoading(false);
    }
  };

  const copyMachineId = () => {
    navigator.clipboard.writeText(machineId);
    toast.success('Machine ID copié dans le presse-papiers');
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <Card className="w-full max-w-2xl">
          <CardContent className="flex items-center justify-center py-12">
            <div className="text-center space-y-4">
              <Shield className="w-16 h-16 text-indigo-600 mx-auto animate-pulse" />
              <p className="text-lg font-medium">Vérification de la licence...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader className="space-y-4 text-center">
          <div className="flex justify-center">
            <div className="w-20 h-20 bg-indigo-600 rounded-full flex items-center justify-center">
              <Shield className="w-12 h-12 text-white" />
            </div>
          </div>
          <div>
            <CardTitle className="text-2xl font-bold">Activation de Licence</CardTitle>
            <CardDescription className="text-base mt-2">
              KoboCollect Photo Downloader
            </CardDescription>
            <p className="text-sm text-gray-500 mt-1">
              © ARCHWAY SARL 2025
            </p>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {/* Statut de la licence */}
          {licenseStatus && !licenseStatus.valid && (
            <Alert variant="destructive">
              <AlertCircle className="w-4 h-4" />
              <AlertDescription className="font-medium">
                {licenseStatus.reason || 'Licence non activée'}
              </AlertDescription>
            </Alert>
          )}

          {licenseStatus && licenseStatus.valid && (
            <Alert className="bg-green-50 border-green-200">
              <CheckCircle className="w-4 h-4 text-green-600" />
              <AlertDescription className="text-green-800 font-medium">
                Licence valide jusqu'au {new Date(licenseStatus.expirationDate).toLocaleDateString('fr-FR')}
                {licenseStatus.daysRemaining && (
                  <span className="block text-sm mt-1">
                    ({licenseStatus.daysRemaining} jours restants)
                  </span>
                )}
              </AlertDescription>
            </Alert>
          )}

          {/* Machine ID */}
          <div className="space-y-3 p-4 bg-gray-50 rounded-lg border">
            <div className="flex items-center gap-2">
              <Monitor className="w-5 h-5 text-gray-600" />
              <Label className="text-base font-semibold">ID de cette machine</Label>
            </div>
            <p className="text-sm text-gray-600">
              Communiquez cet identifiant à ARCHWAY SARL pour obtenir votre clé de licence
            </p>
            <div className="flex gap-2">
              <Input
                value={machineId}
                readOnly
                className="font-mono text-sm bg-white"
              />
              <Button onClick={copyMachineId} variant="outline" size="icon">
                <Copy className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Activation */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Key className="w-5 h-5 text-indigo-600" />
              <Label htmlFor="license" className="text-base font-semibold">
                Clé de licence
              </Label>
            </div>
            <Input
              id="license"
              type="text"
              placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX"
              value={licenseKey}
              onChange={(e) => setLicenseKey(e.target.value.toUpperCase())}
              className="font-mono"
            />
            <Button 
              onClick={handleActivate} 
              className="w-full"
              disabled={loading || !licenseKey.trim()}
            >
              {loading ? 'Activation...' : 'Activer la licence'}
            </Button>
          </div>

          {/* Informations */}
          <div className="text-center text-sm text-gray-500 pt-4 border-t space-y-2">
            <p className="font-medium">
              🔒 Logiciel protégé - Non copiable
            </p>
            <p>
              Cette licence est unique et liée à cet ordinateur.
            </p>
            <p>
              Pour obtenir une licence, contactez ARCHWAY SARL
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
