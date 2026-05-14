import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Progress } from './ui/progress';
import { Alert, AlertDescription } from './ui/alert';
import { AlertCircle, CheckCircle2, Upload, RefreshCw } from 'lucide-react';
import { useState, useEffect } from 'react';
import { projectId, publicAnonKey } from '../../../utils/supabase/info';

interface SyncPanelProps {
  koboToken: string;
  koboUrl: string;
  googleDriveToken: string;
}

interface KoboForm {
  uid: string;
  name: string;
}

export function SyncPanel({ koboToken, koboUrl, googleDriveToken }: SyncPanelProps) {
  const [forms, setForms] = useState<KoboForm[]>([]);
  const [selectedForm, setSelectedForm] = useState('');
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [syncResult, setSyncResult] = useState<any>(null);

  const isConfigured = koboToken && koboUrl && googleDriveToken;

  useEffect(() => {
    if (isConfigured) {
      loadForms();
    }
  }, [koboToken, koboUrl]);

  const loadForms = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${koboUrl}/api/v2/assets/`, {
        headers: {
          Authorization: `Token ${koboToken}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        const formsList = data.results.filter((asset: any) => asset.asset_type === 'survey');
        setForms(formsList);
      }
    } catch (error) {
      console.error('Error loading forms:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async () => {
    if (!selectedForm) {
      alert('Veuillez sélectionner un formulaire');
      return;
    }

    setSyncing(true);
    setProgress(0);
    setSyncResult(null);

    try {
      const serverUrl = `https://${projectId}.supabase.co/functions/v1/make-server-d8cc8b50/sync`;
      
      const response = await fetch(serverUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          koboToken,
          koboUrl,
          googleDriveToken,
          formUid: selectedForm,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setProgress(100);
        setSyncResult({
          success: true,
          ...data,
        });
      } else {
        setSyncResult({
          success: false,
          error: data.error || 'Erreur inconnue',
        });
      }
    } catch (error) {
      setSyncResult({
        success: false,
        error: error instanceof Error ? error.message : 'Erreur inconnue',
      });
    } finally {
      setSyncing(false);
    }
  };

  if (!isConfigured) {
    return (
      <Card>
        <CardContent className="pt-6">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Veuillez d'abord configurer KoboCollect et Google Drive dans l'onglet Configuration
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="w-5 h-5" />
            Synchronisation des photos
          </CardTitle>
          <CardDescription>
            Sélectionnez un formulaire et synchronisez les photos vers Google Drive
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Formulaire KoboCollect</Label>
            <div className="flex gap-2">
              <Select value={selectedForm} onValueChange={setSelectedForm}>
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder="Sélectionnez un formulaire" />
                </SelectTrigger>
                <SelectContent>
                  {forms.map((form) => (
                    <SelectItem key={form.uid} value={form.uid}>
                      {form.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="outline" onClick={loadForms} disabled={loading}>
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>
            </div>
            <p className="text-sm text-gray-500">
              Les photos seront organisées dans des dossiers selon le numéro NPI
            </p>
          </div>

          <Button 
            onClick={handleSync} 
            disabled={!selectedForm || syncing}
            className="w-full"
            size="lg"
          >
            {syncing ? 'Synchronisation en cours...' : 'Démarrer la synchronisation'}
          </Button>

          {syncing && (
            <div className="space-y-2">
              <Progress value={progress} />
              <p className="text-sm text-center text-gray-500">
                Synchronisation en cours...
              </p>
            </div>
          )}

          {syncResult && (
            <Alert variant={syncResult.success ? 'default' : 'destructive'}>
              {syncResult.success ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <AlertDescription>
                    <div className="space-y-1">
                      <p className="font-semibold">✅ Synchronisation réussie !</p>
                      <p>📸 Photos uploadées : {syncResult.photosUploaded}</p>
                      <p>📁 Dossiers créés : {syncResult.foldersCreated}</p>
                      <p>📋 Soumissions traitées : {syncResult.submissionsProcessed}</p>
                    </div>
                  </AlertDescription>
                </>
              ) : (
                <>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    <p className="font-semibold">❌ Erreur</p>
                    <p>{syncResult.error}</p>
                  </AlertDescription>
                </>
              )}
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
