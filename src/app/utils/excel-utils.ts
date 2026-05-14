import * as XLSX from 'xlsx';

interface ExcelColumn {
  key: string;
  label: string;
  width?: number;
}

// Column mapping for KoboCollect to Excel
export const KOBO_TO_EXCEL_MAPPING: Record<string, ExcelColumn> = {
  'npi': { key: 'NPI', label: 'NPI', width: 15 },
  'nom': { key: 'NOM', label: 'NOM', width: 20 },
  'prenom': { key: 'PRENOM', label: 'PRENOM', width: 20 },
  'sexe': { key: 'SEXE', label: 'SEXE', width: 10 },
  'date_naissance': { key: 'DATE_NAISSANCE', label: 'DATE DE NAISSANCE', width: 15 },
  'pays_naissance': { key: 'PAYS_NAISSANCE', label: 'PAYS DE NAISSANCE', width: 20 },
  'departement_naissance': { key: 'DEPARTEMENT_NAISSANCE', label: 'DEPARTEMENT DE NAISSANCE', width: 25 },
  'commune_naissance': { key: 'COMMUNE_NAISSANCE', label: 'COMMUNE DE NAISSANCE', width: 25 },
  'arrondissement_naissance': { key: 'ARRONDISSEMENT_NAISSANCE', label: 'ARRONDISSEMENT DE NAISSANCE', width: 30 },
  'region_naissance': { key: 'REGION_NAISSANCE', label: 'REGION DE NAISSANCE', width: 20 },
  'etat_naissance': { key: 'ETAT_NAISSANCE', label: 'ETAT DE NAISSANCE', width: 20 },
  'pays_residence': { key: 'PAYS_RESIDENCE', label: 'PAYS DE RESIDENCE', width: 20 },
  'departement_residence': { key: 'DEPARTEMENT_RESIDENCE', label: 'DEPARTEMENT DE RESIDENCE', width: 25 },
  'commune_residence': { key: 'COMMUNE_RESIDENCE', label: 'COMMUNE DE RESIDENCE', width: 25 },
  'arrondissement_residence': { key: 'ARRONDISSEMENT_RESIDENCE', label: 'ARRONDISSEMENT DE RESIDENCE', width: 30 },
  'quartier_village': { key: 'QUARTIER_VILLAGE', label: 'QUARTIER/VILLAGE', width: 25 },
  'tel1': { key: 'TEL1', label: 'TELEPHONE 1', width: 15 },
  'tel2': { key: 'TEL2', label: 'TELEPHONE 2', width: 15 },
  'situation_matrimoniale': { key: 'SITUATION_MATRIMONIALE', label: 'SITUATION MATRIMONIALE', width: 20 },
  'nombre_enfants': { key: 'NOMBRE_ENFANTS', label: 'NOMBRE D\'ENFANTS', width: 15 },
  'profession': { key: 'PROFESSION', label: 'PROFESSION', width: 25 },
  'autres_activitees': { key: 'AUTRES_ACTIVITEES', label: 'AUTRES ACTIVITES', width: 30 },
  'diplomes_academiques': { key: 'DIPLOMES_ACADEMIQUES', label: 'DIPLOMES ACADEMIQUES', width: 30 },
  'diplome_plus_eleve': { key: 'DIPLOME_PLUS_ELEVE', label: 'DIPLOME LE PLUS ELEVE', width: 25 },
  'photo_identite': { key: 'PHOTO_IDENTITE', label: 'PHOTO IDENTITE (LIEN)', width: 60 },
  'photo_piece': { key: 'PHOTO_PIECE', label: 'PHOTO PIECE (LIEN)', width: 60 },
  'photo_signature': { key: 'PHOTO_SIGNATURE', label: 'PHOTO SIGNATURE (LIEN)', width: 60 },
};

/**
 * Transform KoboCollect data to Excel format with proper column names
 */
export function transformDataForExcel(data: any[]): any[] {
  return data.map(row => {
    const transformedRow: any = {};
    
    Object.keys(row).forEach(key => {
      const lowerKey = key.toLowerCase();
      const mapping = KOBO_TO_EXCEL_MAPPING[lowerKey];
      
      if (mapping) {
        transformedRow[mapping.label] = row[key];
      } else {
        // Keep unmapped columns as-is
        transformedRow[key] = row[key];
      }
    });
    
    return transformedRow;
  });
}

/**
 * Export data to Excel with formatting
 */
export function exportToExcel(
  data: any[],
  filename: string = 'export.xlsx',
  sheetName: string = 'Données'
): void {
  if (data.length === 0) {
    throw new Error('No data to export');
  }

  // Transform data
  const transformedData = transformDataForExcel(data);

  // Create worksheet
  const ws = XLSX.utils.json_to_sheet(transformedData);

  // Set column widths
  const cols = Object.keys(transformedData[0]).map(key => {
    // Find the mapping for this column
    const mappingEntry = Object.values(KOBO_TO_EXCEL_MAPPING).find(
      m => m.label === key
    );
    return { wch: mappingEntry?.width || 20 };
  });
  ws['!cols'] = cols;

  // Create workbook
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);

  // Write file
  XLSX.writeFile(wb, filename);
}

/**
 * Detect duplicate NPIs in submissions
 */
export function detectDuplicateNPIs(data: any[]): {
  duplicates: Set<string>;
  duplicateRecords: any[];
} {
  const npiCount = new Map<string, number>();
  const npiRecords = new Map<string, any[]>();
  const duplicates = new Set<string>();

  data.forEach(submission => {
    // Try different possible NPI field names
    const npi = submission.npi || submission.NPI || submission.Npi || 
                submission['NPI'] || submission['npi'];
    
    if (npi) {
      const count = (npiCount.get(npi) || 0) + 1;
      npiCount.set(npi, count);
      
      // Store records with this NPI
      if (!npiRecords.has(npi)) {
        npiRecords.set(npi, []);
      }
      npiRecords.get(npi)?.push(submission);
      
      if (count > 1) {
        duplicates.add(npi);
      }
    }
  });

  // Get all records with duplicate NPIs
  const duplicateRecords: any[] = [];
  duplicates.forEach(npi => {
    const records = npiRecords.get(npi) || [];
    duplicateRecords.push(...records);
  });

  return { duplicates, duplicateRecords };
}

/**
 * Get photo URLs from submission
 */
export function getPhotoUrls(submission: any): {
  photoIdentite?: string;
  photoPiece?: string;
  photoSignature?: string;
} {
  // Try different possible field names for photos
  const photoIdentite = submission.photo_identite || submission.PHOTO_IDENTITE || 
                        submission['photo_identite'] || submission['PHOTO_IDENTITE'];
  
  const photoPiece = submission.photo_piece || submission.PHOTO_PIECE || 
                     submission['photo_piece'] || submission['PHOTO_PIECE'];
  
  const photoSignature = submission.photo_signature || submission.PHOTO_SIGNATURE || 
                         submission['photo_signature'] || submission['PHOTO_SIGNATURE'];

  return {
    photoIdentite,
    photoPiece,
    photoSignature,
  };
}

/**
 * Format date for display
 */
export function formatDate(dateString: string): string {
  if (!dateString) return '';
  
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  } catch {
    return dateString;
  }
}
