import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Button } from './ui/button';
import { AlertCircle, CheckCircle2, Key } from 'lucide-react';
import { Alert, AlertDescription } from './ui/alert';
import { useState, useEffect } from 'react';
import { projectId, publicAnonKey } from '../../../utils/supabase/info';

interface ConfigurationPanelProps {
  koboToken: string;
  setKoboToken: (token: string) => void;
  koboUrl: string;
  setKoboUrl: (url: string) => void;
}

export function ConfigurationPanel({
  koboToken,
  setKoboToken,
  koboUrl,
  setKoboUrl,
}: ConfigurationPanelProps) {
  const [testStatus, setTestStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [testMessage, setTestMessage] = useState('');

  // Check if running in Electron
  const isElectron = typeof window !== 'undefined' && window.electronAPI;

  const handleTestKoboConnection = async () => {
    if (!koboToken || !koboUrl) {
      setTestStatus('error');
      setTestMessage('Veuillez remplir tous les champs KoboCollect');
      return;
    }

    setTestStatus('idle');
    setTestMessage('');

    try {
      let data;
      
      if (isElectron) {
        // Use Electron API
        data = await window.electronAPI.testKobo({ koboToken, koboUrl });
      } else {
        // Use Supabase backend (fallback for web version)
        const serverUrl = `https://${projectId}.supabase.co/functions/v1/make-server-d8cc8b50/test-kobo`;
        
        const response = await fetch(serverUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            koboToken,
            koboUrl,
          }),
        });

        data = await response.json();
      }

      if (data.success) {
        setTestStatus('success');
        setTestMessage(`✅ Connexion à KoboCollect réussie ! ${data.assetsCount} formulaire(s) trouvé(s).`);
      } else {
        setTestStatus('error');
        setTestMessage(`❌ ${data.error || 'Échec de la connexion. Vérifiez votre token et URL.'}`);
      }
    } catch (error) {
      setTestStatus('error');
      setTestMessage(`❌ Erreur : ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
      console.error('KoboCollect connection test error:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* KoboCollect Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="w-5 h-5" />
            Configuration KoboCollect
          </CardTitle>
          <CardDescription>
            Configurez l'accès à votre compte KoboCollect
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="kobo-url">URL du serveur</Label>
            <Input
              id="kobo-url"
              type="url"
              placeholder="https://kf.kobotoolbox.org"
              value={koboUrl}
              onChange={(e) => setKoboUrl(e.target.value)}
            />
            <p className="text-sm text-gray-500">
              URL par défaut pour les comptes gratuits : https://kf.kobotoolbox.org
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="kobo-token">Token API</Label>
            <Input
              id="kobo-token"
              type="password"
              placeholder="Votre token API KoboCollect"
              value={koboToken}
              onChange={(e) => setKoboToken(e.target.value)}
            />
            <p className="text-sm text-gray-500">
              Obtenez votre token dans : Account Settings → Security → API Token
            </p>
          </div>

          <Button onClick={handleTestKoboConnection} className="w-full">
            Tester la connexion
          </Button>

          {testStatus !== 'idle' && (
            <Alert variant={testStatus === 'success' ? 'default' : 'destructive'}>
              {testStatus === 'success' ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <AlertCircle className="h-4 w-4" />
              )}
              <AlertDescription>{testMessage}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
}