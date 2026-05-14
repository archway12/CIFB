import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Download, Search, AlertTriangle, FileSpreadsheet } from 'lucide-react';
import { toast } from 'sonner';
import { exportToExcel, detectDuplicateNPIs } from '../utils/excel-utils';

interface DataTabProps {
  koboToken: string;
  koboUrl: string;
}

interface Submission {
  [key: string]: any;
  _id: number;
  npi?: string;
}

export function DataTab({ koboToken, koboUrl }: DataTabProps) {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [filteredSubmissions, setFilteredSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [formId, setFormId] = useState('');
  const [duplicates, setDuplicates] = useState<Set<string>>(new Set());

  // Fetch submissions from KoboCollect
  const fetchSubmissions = async () => {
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

    setLoading(true);
    try {
      // Use Electron API
      const result = await window.electronAPI.fetchKoboData(koboUrl, formId, koboToken);
      if (!result.success) {
        throw new Error(result.error || 'Erreur inconnue');
      }
      
      const data = result.data || [];

      setSubmissions(data);
      setFilteredSubmissions(data);
      
      // Detect duplicates
      const { duplicates: dupes } = detectDuplicateNPIs(data);
      setDuplicates(dupes);
      
      if (dupes.size > 0) {
        toast.warning(`${dupes.size} NPI en doublon détecté(s) !`, {
          description: 'Les lignes en rouge indiquent des potentielles fraudes',
        });
      } else {
        toast.success(`${data.length} soumissions chargées avec succès`);
      }
    } catch (error) {
      console.error('Error fetching submissions:', error);
      toast.error('Erreur lors de la récupération des données');
    } finally {
      setLoading(false);
    }
  };

  // Filter submissions based on search term
  useEffect(() => {
    if (!searchTerm) {
      setFilteredSubmissions(submissions);
      return;
    }

    const filtered = submissions.filter(submission => {
      return Object.values(submission).some(value => 
        String(value).toLowerCase().includes(searchTerm.toLowerCase())
      );
    });
    setFilteredSubmissions(filtered);
  }, [searchTerm, submissions]);

  // Export to Excel with proper formatting
  const handleExportToExcel = () => {
    if (filteredSubmissions.length === 0) {
      toast.error('Aucune donnée à exporter');
      return;
    }

    try {
      const date = new Date().toISOString().split('T')[0];
      const filename = `kobo_liaison_${date}.xlsx`;
      exportToExcel(filteredSubmissions, filename, 'Données KoboCollect');
      toast.success('Fichier Excel téléchargé avec succès');
    } catch (error) {
      console.error('Error exporting to Excel:', error);
      toast.error('Erreur lors de l\'export Excel');
    }
  };

  // Get table headers from first submission
  const getHeaders = () => {
    if (filteredSubmissions.length === 0) return [];
    const firstSubmission = filteredSubmissions[0];
    return Object.keys(firstSubmission).filter(key => !key.startsWith('_'));
  };

  // Check if submission has duplicate NPI
  const isDuplicate = (submission: Submission) => {
    const npi = submission.npi || submission.NPI || submission.Npi;
    return npi && duplicates.has(npi);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileSpreadsheet className="w-6 h-6" />
          Gestion des Données
        </CardTitle>
        <CardDescription>
          Visualisez, filtrez et exportez les données de vos formulaires KoboCollect
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Form ID Input */}
        <div className="flex gap-2">
          <Input
            placeholder="ID du formulaire (ex: aRfwKqRwNn3qgyNMe6uWoJ)"
            value={formId}
            onChange={(e) => setFormId(e.target.value)}
            className="flex-1"
          />
          <Button onClick={fetchSubmissions} disabled={loading}>
            {loading ? 'Chargement...' : 'Charger les données'}
          </Button>
        </div>

        {/* Search and Export */}
        {submissions.length > 0 && (
          <>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Rechercher dans les données..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Button onClick={handleExportToExcel} variant="outline">
                <Download className="w-4 h-4 mr-2" />
                Exporter Excel
              </Button>
            </div>

            {/* Duplicate Alert */}
            {duplicates.size > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-red-900">
                    {duplicates.size} NPI en doublon détecté(s)
                  </h4>
                  <p className="text-sm text-red-700 mt-1">
                    Les lignes en rouge peuvent indiquer des soumissions frauduleuses.
                    Vérifiez les NPI : {Array.from(duplicates).slice(0, 5).join(', ')}
                    {duplicates.size > 5 && '...'}
                  </p>
                </div>
              </div>
            )}

            {/* Statistics */}
            <div className="flex gap-4">
              <Badge variant="secondary">
                Total: {submissions.length}
              </Badge>
              <Badge variant="secondary">
                Affichés: {filteredSubmissions.length}
              </Badge>
              {duplicates.size > 0 && (
                <Badge variant="destructive">
                  Doublons: {duplicates.size}
                </Badge>
              )}
            </div>

            {/* Data Table */}
            <div className="border rounded-lg overflow-x-auto max-h-[500px] overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    {getHeaders().map(header => (
                      <TableHead key={header}>{header}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSubmissions.map((submission, index) => (
                    <TableRow 
                      key={submission._id || index}
                      className={isDuplicate(submission) ? 'bg-red-50' : ''}
                    >
                      {getHeaders().map(header => (
                        <TableCell key={header}>
                          {isDuplicate(submission) && (header === 'npi' || header === 'NPI' || header === 'Npi') ? (
                            <span className="flex items-center gap-1 text-red-700 font-semibold">
                              <AlertTriangle className="w-4 h-4" />
                              {String(submission[header])}
                            </span>
                          ) : (
                            String(submission[header] || '')
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}

        {submissions.length === 0 && !loading && (
          <div className="text-center py-12 text-gray-500">
            <FileSpreadsheet className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>Aucune donnée chargée</p>
            <p className="text-sm">Entrez l'ID du formulaire et cliquez sur "Charger les données"</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}