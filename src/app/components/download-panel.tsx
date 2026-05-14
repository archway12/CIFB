import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Label } from './ui/label';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Progress } from './ui/progress';
import { Alert, AlertDescription } from './ui/alert';
import { Checkbox } from './ui/checkbox';
import { AlertCircle, CheckCircle2, Download, RefreshCw, FolderArchive, AlertTriangle, Camera } from 'lucide-react';
import { useState, useEffect } from 'react';

interface DownloadPanelProps {
  koboToken: string;
  koboUrl: string;
}

interface KoboForm {
  uid: string;
  name: string;
}

interface PhotoField {
  fieldName: string;
  label: string;
  count: number;
}

interface PhotoFieldMapping {
  fieldName: string;
  customName: string;
}

interface Duplicate {
  npi: string;
  count: number;
  submissions: Array<{ _id: string; date: string }>;
}

export function DownloadPanel({ koboToken, koboUrl }: DownloadPanelProps) {
  const [forms, setForms] = useState<KoboForm[]>([]);
  const [selectedForm, setSelectedForm] = useState('');
  const [photoFields, setPhotoFields] = useState<PhotoField[]>([]);
  const [selectedPhotoFields, setSelectedPhotoFields] = useState<string[]>([]);
  const [photoFieldMappings, setPhotoFieldMappings] = useState<Map<string, string>>(new Map());
  const [duplicates, setDuplicates] = useState<Duplicate[]>([]);
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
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
      if (isElectron) {
        const data = await window.electronAPI.getForms({ koboToken, koboUrl });
        if (data.success && data.forms) {
          setForms(data.forms);
          console.log(`Loaded ${data.forms.length} forms`);
        }
      }
    } catch (error) {
      console.error('Error loading forms:', error);
    } finally {
      setLoading(false);
    }
  };

  const analyzeForm = async () => {
    if (!selectedForm) return;

    setAnalyzing(true);
    setPhotoFields([]);
    setSelectedPhotoFields([]);
    setDuplicates([]);
    setDownloadResult(null);

    try {
      if (isElectron) {
        // Get submissions
        const result = await window.electronAPI.getSubmissions({
          koboToken,
          koboUrl,
          formUid: selectedForm,
        });

        if (!result.success || !result.submissions) {
          throw new Error(result.error || 'Erreur lors de la récupération des soumissions');
        }

        const submissions = result.submissions;

        // Analyze photo fields
        const photoFieldsMap = new Map<string, PhotoField>();
        const npiMap = new Map<string, Array<{ _id: string; date: string }>>();

        submissions.forEach((submission: any) => {
          // Find NPI
          const npi = submission.NPI || 
                      submission.npi || 
                      submission.numero_npi || 
                      submission.numeroNPI ||
                      submission.number_npi ||
                      submission.npi_number ||
                      submission['identification_demandeur/npi'] ||
                      submission['identification/npi'] ||
                      submission['demandeur/npi'] ||
                      submission['group_npi/npi'];

          // Track NPI duplicates
          if (npi) {
            const existing = npiMap.get(npi) || [];
            existing.push({
              _id: submission._id,
              date: submission.end || submission.start || 'Date inconnue',
            });
            npiMap.set(npi, existing);
          }

          // Find photo fields
          const attachments = submission._attachments || [];
          attachments.forEach((att: any) => {
            if (att.mimetype && att.mimetype.startsWith('image/') && att.question_xpath) {
              const fieldName = att.question_xpath;
              const existing = photoFieldsMap.get(fieldName);
              if (existing) {
                existing.count++;
              } else {
                // Extract label from xpath
                const parts = fieldName.split('/');
                const label = parts[parts.length - 1] || fieldName;
                photoFieldsMap.set(fieldName, {
                  fieldName,
                  label,
                  count: 1,
                });
              }
            }
          });
        });

        // Convert to arrays
        const photoFieldsArray = Array.from(photoFieldsMap.values());
        setPhotoFields(photoFieldsArray);
        
        // Select all by default and initialize mappings with default names
        setSelectedPhotoFields(photoFieldsArray.map(f => f.fieldName));
        
        // Initialize default mappings
        const defaultMappings = new Map<string, string>();
        photoFieldsArray.forEach(field => {
          defaultMappings.set(field.fieldName, field.label);
        });
        setPhotoFieldMappings(defaultMappings);

        // Find duplicates
        const duplicatesArray: Duplicate[] = [];
        npiMap.forEach((submissionList, npi) => {
          if (submissionList.length > 1) {
            duplicatesArray.push({
              npi,
              count: submissionList.length,
              submissions: submissionList,
            });
          }
        });
        setDuplicates(duplicatesArray);

        console.log(`Found ${photoFieldsArray.length} photo fields`);
        console.log(`Found ${duplicatesArray.length} duplicate NPIs`);
      }
    } catch (error) {
      console.error('Error analyzing form:', error);
      alert(`Erreur: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDownload = async () => {
    if (!selectedForm) {
      alert('Veuillez sélectionner un formulaire');
      return;
    }

    if (selectedPhotoFields.length === 0) {
      alert('Veuillez sélectionner au moins un champ photo');
      return;
    }

    setDownloading(true);
    setProgress(5);
    setProgressMessage('Préparation du téléchargement...');
    setDownloadResult(null);

    try {
      if (isElectron) {
        // Convert Map to object for IPC
        const mappingsObject: Record<string, string> = {};
        photoFieldMappings.forEach((value, key) => {
          if (value) {
            mappingsObject[key] = value;
          }
        });

        const result = await window.electronAPI.generateZipWithOptions({
          koboToken,
          koboUrl,
          formUid: selectedForm,
          photoFields: selectedPhotoFields,
          photoFieldMappings: mappingsObject,
        });

        setProgress(100);

        if (result.success) {
          setDownloadResult({
            success: true,
            message: `${result.photosDownloaded} photo(s) téléchargée(s) depuis ${result.npiFolders} dossier(s) NPI`,
            filePath: result.filePath,
          });
        } else {
          setDownloadResult({
            success: false,
            error: result.error || 'Erreur inconnue',
          });
        }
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

  const togglePhotoField = (fieldName: string) => {
    if (selectedPhotoFields.includes(fieldName)) {
      setSelectedPhotoFields(selectedPhotoFields.filter(f => f !== fieldName));
    } else {
      setSelectedPhotoFields([...selectedPhotoFields, fieldName]);
    }
  };

  const updatePhotoFieldMapping = (fieldName: string, customName: string) => {
    const newMappings = new Map(photoFieldMappings);
    newMappings.set(fieldName, customName);
    setPhotoFieldMappings(newMappings);
  };

  const selectAllPhotoFields = () => {
    setSelectedPhotoFields(photoFields.map(f => f.fieldName));
  };

  const deselectAllPhotoFields = () => {
    setSelectedPhotoFields([]);
  };

  if (!isConfigured) {
    return (
      <Card>
        <CardContent className="pt-6">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Veuillez d'abord configurer KoboCollect dans l'onglet Configuration
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Form Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Download className="w-5 h-5" />
            Téléchargement des photos
          </CardTitle>
          <CardDescription>
            Sélectionnez un formulaire et choisissez les champs photo à télécharger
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
          </div>

          <Button 
            onClick={analyzeForm} 
            disabled={!selectedForm || analyzing}
            className="w-full"
            variant="secondary"
          >
            <Camera className="w-5 h-5 mr-2" />
            {analyzing ? 'Analyse en cours...' : 'Analyser les champs photo'}
          </Button>
        </CardContent>
      </Card>

      {/* Duplicate Detection */}
      {duplicates.length > 0 && (
        <Card className="border-orange-200 bg-orange-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-orange-700">
              <AlertTriangle className="w-5 h-5" />
              Détection de doublons NPI
            </CardTitle>
            <CardDescription className="text-orange-600">
              {duplicates.length} NPI en double détecté(s)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-[300px] overflow-y-auto">
              {duplicates.map((dup) => (
                <div key={dup.npi} className="bg-white p-3 rounded-lg border border-orange-200">
                  <div className="font-semibold text-orange-700">
                    NPI: {dup.npi} - {dup.count} occurrences
                  </div>
                  <div className="text-sm text-gray-600 mt-1">
                    {dup.submissions.map((sub, idx) => (
                      <div key={sub._id}>
                        {idx + 1}. {sub.date}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <Alert className="mt-4 bg-orange-100 border-orange-300">
              <AlertTriangle className="h-4 w-4 text-orange-700" />
              <AlertDescription className="text-orange-700">
                ⚠️ Ces NPI ont plusieurs soumissions. Vérifiez s'il s'agit de fraudes ou d'erreurs de saisie.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      )}

      {/* Photo Fields Selection */}
      {photoFields.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Camera className="w-5 h-5" />
              Sélection des champs photo
            </CardTitle>
            <CardDescription>
              Cochez les champs photo que vous souhaitez télécharger ({selectedPhotoFields.length}/{photoFields.length} sélectionnés)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={selectAllPhotoFields}>
                Tout sélectionner
              </Button>
              <Button variant="outline" size="sm" onClick={deselectAllPhotoFields}>
                Tout désélectionner
              </Button>
            </div>

            <div className="space-y-2 max-h-[300px] overflow-y-auto border rounded-lg p-4">
              {photoFields.map((field) => (
                <div key={field.fieldName} className="space-y-2 p-3 border-b last:border-b-0">
                  <div className="flex items-center space-x-3">
                    <Checkbox
                      id={field.fieldName}
                      checked={selectedPhotoFields.includes(field.fieldName)}
                      onCheckedChange={() => togglePhotoField(field.fieldName)}
                    />
                    <label
                      htmlFor={field.fieldName}
                      className="flex-1 text-sm cursor-pointer"
                    >
                      <div className="font-medium">{field.label}</div>
                      <div className="text-gray-500 text-xs">{field.count} photo(s)</div>
                    </label>
                  </div>
                  <div className="ml-8">
                    <Label htmlFor={`path-${field.fieldName}`} className="text-xs text-gray-600">
                      Nom de fichier personnalisé (sans extension)
                    </Label>
                    <Input
                      id={`path-${field.fieldName}`}
                      type="text"
                      placeholder={field.label}
                      value={photoFieldMappings.get(field.fieldName) || ''}
                      onChange={(e) => updatePhotoFieldMapping(field.fieldName, e.target.value)}
                      className="mt-1 h-8 text-sm"
                      disabled={!selectedPhotoFields.includes(field.fieldName)}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Exemple: {photoFieldMappings.get(field.fieldName) || field.label}.jpg
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <Button 
              onClick={handleDownload} 
              disabled={selectedPhotoFields.length === 0 || downloading}
              className="w-full"
              size="lg"
            >
              <FolderArchive className="w-5 h-5 mr-2" />
              {downloading ? 'Téléchargement en cours...' : `Télécharger le ZIP (${selectedPhotoFields.length} champs)`}
            </Button>

            {downloading && (
              <div className="space-y-2">
                <Progress value={progress} />
                <p className="text-sm text-center text-gray-600">
                  {progressMessage}
                </p>
              </div>
            )}

            {downloadResult && (
              <Alert variant={downloadResult.success ? 'default' : 'destructive'}>
                {downloadResult.success ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <AlertDescription>
                      <div className="space-y-1">
                        <p className="font-semibold">✅ Téléchargement réussi !</p>
                        <p>{downloadResult.message}</p>
                        {downloadResult.filePath && (
                          <p className="text-xs text-gray-500">Fichier: {downloadResult.filePath}</p>
                        )}
                      </div>
                    </AlertDescription>
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      <p className="font-semibold">❌ Erreur</p>
                      <p>{downloadResult.error}</p>
                    </AlertDescription>
                  </>
                )}
              </Alert>
            )}
          </CardContent>
        </Card>
      )}

      {/* Info Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">ℹ️ Comment ça marche ?</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-gray-600">
          <p>1. Sélectionnez votre formulaire KoboCollect</p>
          <p>2. Cliquez sur "Analyser" pour découvrir tous les champs photo</p>
          <p>3. L'application détecte automatiquement les doublons NPI (fraudes potentielles)</p>
          <p>4. Choisissez les champs photo que vous souhaitez télécharger</p>
          <p>5. Les photos sont organisées dans un ZIP par dossier NPI</p>
          <p className="pt-2 font-semibold">📦 Structure : Kobo_photos/NPI_123456/photo_identite.jpg, photo_piece.jpg...</p>
        </CardContent>
      </Card>
    </div>
  );
}