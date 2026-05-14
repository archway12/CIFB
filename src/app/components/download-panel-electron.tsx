import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Progress } from './ui/progress';
import { Alert, AlertDescription } from './ui/alert';
import { AlertCircle, CheckCircle2, Download, RefreshCw, FolderArchive } from 'lucide-react';
import { useState, useEffect } from 'react';

interface DownloadPanelProps {
  koboToken: string;
  koboUrl: string;
}

interface KoboForm {
  uid: string;
  name: string;
}

export function DownloadPanel({ koboToken, koboUrl }: DownloadPanelProps) {
  const [forms, setForms] = useState<KoboForm[]>([]);
  const [selectedForm, setSelectedForm] = useState('');
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState('');
  const [downloadResult, setDownloadResult] = useState<any>(null);

  const isConfigured = koboToken && koboUrl;
  const isElectron = typeof window !== 'undefined' && window.electronAPI;

  useEffect(() => {
    if (isConfigured) {
      loadForms();
    }
  }, [koboToken, koboUrl]);

  // Listen to progress updates from Electron
  useEffect(() => {
    if (isElectron && downloading) {
      window.electronAPI.onZipProgress((data) => {
        const progressPercent = Math.round((data.current / data.total) * 80) + 10;
        setProgress(progressPercent);
        setProgressMessage(data.message);
      });

      return () => {
        window.electronAPI.removeZipProgressListener();
      };
    }
  }, [isElectron, downloading]);

  const loadForms = async () => {
    setLoading(true);
    try {
      const data = await window.electronAPI.getForms({ koboToken, koboUrl });

      if (data.success && data.forms) {
        setForms(data.forms);
        console.log(`Loaded ${data.forms.length} forms`);
      } else {
        console.error('Failed to load forms:', data.error);
      }
    } catch (error) {
      console.error('Error loading forms:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!selectedForm) {
      alert('Veuillez sélectionner un formulaire');
      return;
    }

    setDownloading(true);
    setProgress(5);
    setProgressMessage('Préparation du téléchargement...');
    setDownloadResult(null);

    try {
      const result = await window.electronAPI.generateZip({
        koboToken,
        koboUrl,
        formUid: selectedForm,
      });

      setProgress(100);

      if (result.success) {
        setDownloadResult({
          success: true,
          message: `✅ ${result.photosDownloaded} photo(s) téléchargée(s) depuis ${result.npiFolders} dossier(s) NPI`,
          filePath: result.filePath,
        });
      } else {
        setDownloadResult({
          success: false,
          error: result.error || 'Erreur inconnue',
        });
      }
    } catch (error) {
      console.error('Download error:', error);
      setDownloadResult({
        success: false,
        error: error instanceof Error ? error.message : 'Erreur inconnue',
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className=\"space-y-6\">
      {/* Instructions */}
      <Card className=\"border-l-4 border-l-blue-500\">
        <CardHeader>
          <CardTitle className=\"text-lg\">📋 Comment ça marche ?</CardTitle>
        </CardHeader>
        <CardContent className=\"space-y-1 text-sm text-gray-600\">
          <p>1. L'application récupère toutes les soumissions du formulaire sélectionné</p>
          <p>2. Pour chaque soumission, elle identifie le numéro NPI</p>
          <p>3. Les photos sont organisées dans des dossiers selon leur NPI</p>
          <p>4. Un fichier ZIP est créé et enregistré sur votre ordinateur</p>
          <p className=\"pt-2 font-semibold\">📦 Structure du ZIP : Kobo_photos/123488168/photo_identite.jpg, photo_piece.jpg, photo_signature.jpg</p>
        </CardContent>
      </Card>

      {/* Configuration Required Alert */}
      {!isConfigured && (
        <Alert variant=\"destructive\">
          <AlertCircle className=\"h-4 w-4\" />
          <AlertDescription>
            Veuillez d'abord configurer KoboCollect dans l'onglet Configuration
          </AlertDescription>
        </Alert>
      )}

      {/* Download Form */}
      {isConfigured && (
        <Card>
          <CardHeader>
            <CardTitle className=\"flex items-center gap-2\">
              <Download className=\"w-5 h-5\" />
              Télécharger les photos
            </CardTitle>
            <CardDescription>
              Sélectionnez un formulaire et téléchargez les photos organisées par NPI
            </CardDescription>
          </CardHeader>
          <CardContent className=\"space-y-4\">
            <div className=\"space-y-2\">
              <Label>Formulaire KoboCollect</Label>
              <div className=\"flex gap-2\">
                <Select value={selectedForm} onValueChange={setSelectedForm}>
                  <SelectTrigger className=\"flex-1\">
                    <SelectValue placeholder=\"Sélectionnez un formulaire\" />
                  </SelectTrigger>
                  <SelectContent>
                    {forms.map((form) => (
                      <SelectItem key={form.uid} value={form.uid}>
                        {form.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  variant=\"outline\"
                  size=\"icon\"
                  onClick={loadForms}
                  disabled={loading}
                >
                  <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                </Button>
              </div>
              {loading && (
                <p className=\"text-sm text-gray-500\">Chargement des formulaires...</p>
              )}
            </div>

            <Button
              onClick={handleDownload}
              disabled={!selectedForm || downloading}
              className=\"w-full\"
            >
              <FolderArchive className=\"w-4 h-4 mr-2\" />
              {downloading ? 'Téléchargement en cours...' : 'Télécharger le ZIP'}
            </Button>

            {/* Progress */}
            {downloading && (
              <div className=\"space-y-2\">
                <Progress value={progress} className=\"w-full\" />
                <p className=\"text-sm text-center text-gray-600\">{progressMessage}</p>
              </div>
            )}

            {/* Result */}
            {downloadResult && (
              <Alert variant={downloadResult.success ? 'default' : 'destructive'}>
                {downloadResult.success ? (
                  <CheckCircle2 className=\"h-4 w-4\" />
                ) : (
                  <AlertCircle className=\"h-4 w-4\" />
                )}
                <AlertDescription>
                  {downloadResult.success ? (
                    <div className=\"space-y-1\">
                      <p>{downloadResult.message}</p>
                      {downloadResult.filePath && (
                        <p className=\"text-sm text-gray-600 mt-2\">
                          📁 Fichier enregistré : <code className=\"text-xs bg-gray-100 px-1 py-0.5 rounded\">{downloadResult.filePath}</code>
                        </p>
                      )}
                    </div>
                  ) : (
                    `❌ ${downloadResult.error}`
                  )}
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
