import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Checkbox } from './ui/checkbox';
import { Badge } from './ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { FileText, Upload, Download, Search, CheckSquare, Square } from 'lucide-react';
import { toast } from 'sonner';

interface MailMergeTabProps {
  koboToken: string;
  koboUrl: string;
}

interface Submission {
  [key: string]: any;
  _id: number;
}

export function MailMergeTab({ koboToken, koboUrl }: MailMergeTabProps) {
  const [formId, setFormId] = useState('');
  const [loading, setLoading] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [flagFile, setFlagFile] = useState<File | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [selectedNPIs, setSelectedNPIs] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');
  const [loadingData, setLoadingData] = useState(false);

  // Extract NPI from submission
  const getNPI = (submission: Submission): string | null => {
    return submission.NPI || 
           submission.npi || 
           submission.numero_npi || 
           submission.numeroNPI ||
           submission.number_npi ||
           submission.npi_number ||
           submission['identification_demandeur/npi'] ||
           submission['identification/npi'] ||
           submission['demandeur/npi'] ||
           submission['group_npi/npi'] ||
           null;
  };

  // Get display name for submission
  const getDisplayName = (submission: Submission): string => {
    const nom = submission.nom || 
                submission.Nom || 
                submission.nom_famille || 
                submission.last_name || 
                submission.surname ||
                submission.family_name ||
                submission['identification/nom'] ||
                submission['demandeur/nom'] ||
                submission['nom_demandeur'] ||
                '';
    const prenom = submission.prenom || 
                   submission.Prenom || 
                   submission.first_name || 
                   submission.given_name ||
                   submission.prenoms ||
                   submission['identification/prenom'] ||
                   submission['demandeur/prenom'] ||
                   submission['prenom_demandeur'] ||
                   '';
    
    if (!nom && !prenom) {
      return 'Sans nom';
    }
    
    return `${prenom} ${nom}`.trim();
  };

  // Load submissions
  const loadSubmissions = async () => {
    if (!koboToken || !formId) {
      toast.error('Veuillez configurer le token et l\'ID du formulaire');
      return;
    }

    const isElectron = typeof window !== 'undefined' && window.electronAPI;
    
    if (!isElectron) {
      toast.error('Cette fonctionnalité nécessite l\'application Electron', {
        description: 'L\'API KoboCollect ne peut pas être appelée directement depuis le navigateur (CORS)',
      });
      return;
    }

    setLoadingData(true);
    try {
      const result = await window.electronAPI.fetchKoboData(koboUrl, formId, koboToken);
      if (!result.success) {
        throw new Error(result.error || 'Erreur lors de la récupération des données');
      }
      
      const data = result.data || [];
      
      // Filter submissions with valid NPI
      const validSubmissions = data.filter((sub: Submission) => getNPI(sub) !== null);
      
      setSubmissions(validSubmissions);
      
      if (validSubmissions.length === 0) {
        toast.warning('Aucune soumission avec NPI trouvée');
      } else {
        toast.success(`${validSubmissions.length} soumission(s) chargée(s)`);
      }
    } catch (error) {
      console.error('Error loading submissions:', error);
      toast.error('Erreur lors du chargement des données');
    } finally {
      setLoadingData(false);
    }
  };

  // Filter submissions based on search
  const getFilteredSubmissions = () => {
    if (!searchTerm) return submissions;
    
    return submissions.filter(submission => {
      const npi = getNPI(submission) || '';
      const name = getDisplayName(submission);
      const searchLower = searchTerm.toLowerCase();
      
      return npi.toLowerCase().includes(searchLower) || 
             name.toLowerCase().includes(searchLower);
    });
  };

  // Toggle NPI selection
  const toggleNPI = (npi: string) => {
    const newSelected = new Set(selectedNPIs);
    if (newSelected.has(npi)) {
      newSelected.delete(npi);
    } else {
      newSelected.add(npi);
    }
    setSelectedNPIs(newSelected);
  };

  // Select/Deselect all visible NPIs
  const toggleAll = () => {
    const filtered = getFilteredSubmissions();
    const allNPIs = filtered.map(sub => getNPI(sub)).filter(Boolean) as string[];
    
    if (allNPIs.every(npi => selectedNPIs.has(npi))) {
      // Deselect all visible
      const newSelected = new Set(selectedNPIs);
      allNPIs.forEach(npi => newSelected.delete(npi));
      setSelectedNPIs(newSelected);
    } else {
      // Select all visible
      const newSelected = new Set(selectedNPIs);
      allNPIs.forEach(npi => newSelected.add(npi));
      setSelectedNPIs(newSelected);
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setLogoFile(e.target.files[0]);
      toast.success('Logo chargé avec succès');
    }
  };

  const handleFlagUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFlagFile(e.target.files[0]);
      toast.success('Drapeau chargé avec succès');
    }
  };

  const generateWordDocuments = async () => {
    if (!koboToken || !formId) {
      toast.error('Veuillez configurer le token et l\'ID du formulaire');
      return;
    }

    if (!logoFile || !flagFile) {
      toast.error('Veuillez charger le logo et le drapeau');
      return;
    }

    if (selectedNPIs.size === 0) {
      toast.error('Veuillez sélectionner au moins un NPI');
      return;
    }

    const isElectron = typeof window !== 'undefined' && window.electronAPI;
    
    if (!isElectron) {
      toast.error('Cette fonctionnalité nécessite l\'application Electron', {
        description: 'L\'API KoboCollect ne peut pas être appelée directement depuis le navigateur (CORS)',
      });
      return;
    }

    setLoading(true);
    try {
      // Filter submissions to only selected NPIs
      const selectedSubmissions = submissions.filter(sub => {
        const npi = getNPI(sub);
        return npi && selectedNPIs.has(npi);
      });

      toast.info(`Génération de ${selectedSubmissions.length} fiche(s)...`, {
        description: 'Préparation des documents Word',
      });

      // Convert logo and flag to base64
      const logoBase64 = await fileToBase64(logoFile);
      const flagBase64 = await fileToBase64(flagFile);

      // Call Electron API to generate Word documents
      const result = await window.electronAPI.generateWordDocuments({
        submissions: selectedSubmissions,
        logoBase64,
        flagBase64,
        koboToken,
        koboUrl
      });

      if (!result.success) {
        throw new Error(result.error || 'Erreur lors de la génération');
      }

      toast.success(`${result.filesGenerated} fiche(s) générée(s) avec succès !`, {
        description: `Fichier ZIP sauvegardé : ${result.fileName}`,
      });
    } catch (error) {
      console.error('Error generating Word documents:', error);
      toast.error('Erreur lors de la génération des documents', {
        description: error instanceof Error ? error.message : 'Erreur inconnue',
      });
    } finally {
      setLoading(false);
    }
  };

  // Helper function to convert file to base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        // Remove data:image/xxx;base64, prefix
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = error => reject(error);
    });
  };

  const filteredSubmissions = getFilteredSubmissions();
  const allVisible = filteredSubmissions.length > 0 && 
                     filteredSubmissions.every(sub => {
                       const npi = getNPI(sub);
                       return npi && selectedNPIs.has(npi);
                     });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="w-6 h-6" />
          Publipostage Word
        </CardTitle>
        <CardDescription>
          Générez automatiquement des fiches d'identification au format Word
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Form ID */}
        <div className="space-y-2">
          <Label htmlFor="mailmerge-formid">ID du formulaire</Label>
          <div className="flex gap-2">
            <Input
              id="mailmerge-formid"
              placeholder="ex: aRfwKqRwNn3qgyNMe6uWoJ"
              value={formId}
              onChange={(e) => setFormId(e.target.value)}
              className="flex-1"
            />
            <Button onClick={loadSubmissions} disabled={loadingData}>
              {loadingData ? 'Chargement...' : 'Charger'}
            </Button>
          </div>
        </div>

        {/* Submissions Selection */}
        {submissions.length > 0 && (
          <div className="space-y-3 border rounded-lg p-4 bg-gray-50">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold">Sélection des bénéficiaires</h4>
              <Badge variant="secondary">
                {selectedNPIs.size} / {submissions.length} sélectionné(s)
              </Badge>
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Rechercher par NPI ou nom..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-white"
              />
            </div>

            {/* Select All */}
            <div className="flex items-center gap-2 pb-2 border-b">
              <Checkbox
                id="select-all"
                checked={allVisible}
                onCheckedChange={toggleAll}
              />
              <Label htmlFor="select-all" className="cursor-pointer text-sm font-medium">
                {allVisible ? 'Tout désélectionner' : 'Tout sélectionner'} ({filteredSubmissions.length})
              </Label>
            </div>

            {/* Submissions List */}
            <div className="max-h-[300px] overflow-y-auto space-y-2">
              {filteredSubmissions.map((submission) => {
                const npi = getNPI(submission);
                const name = getDisplayName(submission);
                
                if (!npi) return null;

                return (
                  <div
                    key={submission._id}
                    className="flex items-center gap-3 p-2 rounded hover:bg-white transition-colors"
                  >
                    <Checkbox
                      id={`npi-${npi}`}
                      checked={selectedNPIs.has(npi)}
                      onCheckedChange={() => toggleNPI(npi)}
                    />
                    <Label 
                      htmlFor={`npi-${npi}`} 
                      className="cursor-pointer flex-1 flex items-center gap-3"
                    >
                      <span className="font-mono text-sm font-semibold text-blue-700">
                        {npi}
                      </span>
                      <span className="text-sm text-gray-700">
                        {name}
                      </span>
                    </Label>
                  </div>
                );
              })}
            </div>

            {filteredSubmissions.length === 0 && (
              <p className="text-center text-sm text-gray-500 py-4">
                Aucun résultat trouvé
              </p>
            )}
          </div>
        )}

        {/* Logo Upload */}
        <div className="space-y-2">
          <Label htmlFor="logo-upload">Logo (PNG/JPG)</Label>
          <div className="flex gap-2">
            <Input
              id="logo-upload"
              type="file"
              accept="image/png,image/jpeg"
              onChange={handleLogoUpload}
              className="flex-1"
            />
            {logoFile && (
              <span className="text-sm text-green-600 flex items-center">
                ✓ {logoFile.name}
              </span>
            )}
          </div>
        </div>

        {/* Flag Upload */}
        <div className="space-y-2">
          <Label htmlFor="flag-upload">Drapeau (PNG/JPG)</Label>
          <div className="flex gap-2">
            <Input
              id="flag-upload"
              type="file"
              accept="image/png,image/jpeg"
              onChange={handleFlagUpload}
              className="flex-1"
            />
            {flagFile && (
              <span className="text-sm text-green-600 flex items-center">
                ✓ {flagFile.name}
              </span>
            )}
          </div>
        </div>

        {/* Preview Section */}
        <div className="border rounded-lg p-4 bg-gray-50">
          <h4 className="font-semibold mb-2">Modèle de fiche d'identification</h4>
          <p className="text-sm text-gray-600 mb-3">
            Le document généré contiendra :
          </p>
          <ul className="text-sm text-gray-700 space-y-1 list-disc list-inside">
            <li>En-tête avec logo et drapeau</li>
            <li>Informations d'identification (NPI, Nom, Prénom, etc.)</li>
            <li>Photo d'identité du membre</li>
            <li>Adresses et contacts</li>
            <li>Situation familiale</li>
            <li>Profession et diplômes</li>
            <li>Zone de signature</li>
          </ul>
        </div>

        {/* Generate Button */}
        <Button 
          onClick={generateWordDocuments} 
          disabled={loading || !formId || !logoFile || !flagFile || selectedNPIs.size === 0}
          className="w-full"
          size="lg"
        >
          <Download className="w-5 h-5 mr-2" />
          {loading ? 'Génération en cours...' : `Générer ${selectedNPIs.size} fiche(s) Word`}
        </Button>

        {/* Instructions */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h4 className="font-semibold text-blue-900 mb-2">Instructions</h4>
          <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
            <li>Entrez l'ID du formulaire et cliquez sur "Charger"</li>
            <li>Sélectionnez les NPI pour lesquels générer des fiches</li>
            <li>Chargez le logo de votre organisation (PNG/JPG)</li>
            <li>Chargez le drapeau (PNG/JPG)</li>
            <li>Cliquez sur "Générer X fiche(s) Word"</li>
            <li>Les documents seront téléchargés dans un fichier ZIP</li>
          </ol>
        </div>
      </CardContent>
    </Card>
  );
}