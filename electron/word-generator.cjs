// Word Document Generator Module using docxtemplater
const PizZip = require('pizzip');
const Docxtemplater = require('docxtemplater');
const ImageModule = require('docxtemplater-image-module-free');

/**
 * Helper function to recursively search for field values in nested objects
 */
function getFieldRecursive(obj, fieldNames) {
  if (!obj || typeof obj !== 'object') return '';
  
  // First, try direct access
  for (const fieldName of fieldNames) {
    if (obj[fieldName]) {
      const value = obj[fieldName];
      if (typeof value !== 'object') {
        return String(value);
      }
    }
  }
  
  // Then search recursively in nested objects
  for (const key in obj) {
    if (typeof obj[key] === 'object' && obj[key] !== null && !Array.isArray(obj[key])) {
      const result = getFieldRecursive(obj[key], fieldNames);
      if (result) return result;
    }
  }
  
  return '';
}

/**
 * Extract all data from submission
 */
function extractSubmissionData(submission) {
  return {
    npi: getFieldRecursive(submission, [
      'NPI', 'npi', 'numero_npi', 'numeroNPI', 'number_npi', 'npi_number',
      'npi', 'identification_demandeur/npi', 'identification/npi', 'demandeur/npi', 'group_npi/npi'
    ]),
    nom: getFieldRecursive(submission, [
      'nom', 'Nom', 'nom_famille', 'last_name', 'surname', 'family_name',
      'identification_demandeur/nom_famille', 'identification/nom_famille', 'identification/nom', 'demandeur/nom', 'nom_demandeur', 'identity/last_name'
    ]),
    prenom: getFieldRecursive(submission, [
      'prenom', 'Prenom', 'first_name', 'given_name', 'prenoms',
      'identification_demandeur/prenom', 'identification/prenom', 'demandeur/prenom', 'prenom_demandeur', 'identity/first_name'
    ]),
    dateNaissance: getFieldRecursive(submission, [
      'date_naissance', 'dateNaissance', 'birth_date', 'date_of_birth', 'dob',
      'naissance_demandeur/date_naissance', 'naissance/date_naissance', 'identification/date_naissance', 'demandeur/date_naissance', 'identity/dob'
    ]),
    lieuNaissance: getFieldRecursive(submission, [
      'lieu_naissance', 'lieuNaissance', 'birth_place', 'place_of_birth',
      'naissance_demandeur/commune', 'naissance_demandeur/arrondissement', 'naissance_demandeur/departement',
      'naissance/commune', 'identification/lieu_naissance', 'demandeur/lieu_naissance', 'identity/birth_place'
    ]),
    sexe: getFieldRecursive(submission, [
      'sexe', 'genre', 'gender', 'sex',
      'identification_demandeur/sexe', 'identification/sexe', 'demandeur/sexe', 'identity/gender'
    ]),
    nationalite: getFieldRecursive(submission, [
      'nationalite', 'nationality', 'pays', 'country',
      'naissance_demandeur/pays', 'adresse_demandeur/pays_001', 'adresse_demandeur/pays', 
      'identification/nationalite', 'demandeur/nationalite', 'identity/nationality'
    ]),
    adresse: getFieldRecursive(submission, [
      'adresse', 'address', 'rue', 'street',
      'adresse_demandeur/rue', 'adresse/rue', 'contact/adresse', 'address/street'
    ]),
    ville: getFieldRecursive(submission, [
      'ville', 'city', 'commune',
      'adresse_demandeur/commune_001', 'adresse_demandeur/commune', 'adresse/ville', 'adresse/commune', 'contact/ville', 'address/city'
    ]),
    quartier: getFieldRecursive(submission, [
      'quartier', 'district', 'neighborhood', 'localite',
      'adresse_demandeur/quartier', 'adresse/quartier', 'contact/quartier', 'address/district'
    ]),
    telephone: getFieldRecursive(submission, [
      'telephone', 'tel', 'phone', 'mobile', 'numero_telephone',
      'adresse_demandeur/telephone1', 'adresse_demandeur/telephone', 'contact/telephone', 'contact/tel', 'contact/phone'
    ]),
    email: getFieldRecursive(submission, [
      'email', 'mail', 'courriel', 'e_mail',
      'adresse_demandeur/email', 'contact/email', 'contact/mail'
    ]),
    situationMatrimoniale: getFieldRecursive(submission, [
      'situation_matrimoniale', 'situationMatrimoniale', 'marital_status', 'etat_civil',
      'matrimoniale_demandeur/situation_matrimoniale_demandeur', 'matrimoniale_demandeur/situation_matrimoniale',
      'famille/situation_matrimoniale', 'family/marital_status'
    ]),
    nombreEnfants: getFieldRecursive(submission, [
      'nombre_enfants', 'nombreEnfants', 'nb_enfants', 'children_count',
      'matrimoniale_demandeur/nombre_enfants', 'famille/nombre_enfants', 'family/children_count'
    ]),
    profession: getFieldRecursive(submission, [
      'profession', 'metier', 'occupation', 'job', 'emploi',
      'profession_demandeur/choix_profession', 'profession_demandeur/profession', 'professionnel/profession', 'professional/occupation'
    ])
  };
}

/**
 * Create a basic Word document template structure
 */
function createBaseTemplate() {
  // Create a minimal valid DOCX structure
  const zip = new PizZip();
  
  // [Content_Types].xml
  zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`);
  
  // _rels/.rels
  zip.folder('_rels').file('.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`);
  
  // word/_rels/document.xml.rels
  zip.folder('word').folder('_rels').file('document.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
</Relationships>`);
  
  // word/document.xml with template placeholders
  zip.folder('word').file('document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p>
      <w:pPr><w:jc w:val="center"/><w:rPr><w:b/><w:sz w:val="32"/></w:rPr></w:pPr>
      <w:r><w:rPr><w:b/><w:sz w:val="32"/></w:rPr><w:t>RÉPUBLIQUE DU BÉNIN</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:jc w:val="center"/></w:pPr>
      <w:r><w:t>═══════════════════════════════════════</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:jc w:val="center"/><w:rPr><w:b/><w:sz w:val="28"/></w:rPr></w:pPr>
      <w:r><w:rPr><w:b/><w:sz w:val="28"/></w:rPr><w:t>FICHE D'IDENTIFICATION</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:jc w:val="center"/></w:pPr>
      <w:r><w:t>═══════════════════════════════════════</w:t></w:r>
    </w:p>
    <w:p><w:pPr><w:spacing w:after="200"/></w:pPr></w:p>
    
    <w:p>
      <w:pPr><w:rPr><w:b/><w:sz w:val="24"/></w:rPr></w:pPr>
      <w:r><w:rPr><w:b/><w:sz w:val="24"/></w:rPr><w:t>INFORMATIONS PERSONNELLES</w:t></w:r>
    </w:p>
    
    <w:tbl>
      <w:tblPr>
        <w:tblW w:w="5000" w:type="pct"/>
        <w:tblBorders>
          <w:top w:val="single" w:sz="4"/>
          <w:left w:val="single" w:sz="4"/>
          <w:bottom w:val="single" w:sz="4"/>
          <w:right w:val="single" w:sz="4"/>
          <w:insideH w:val="single" w:sz="4"/>
          <w:insideV w:val="single" w:sz="4"/>
        </w:tblBorders>
      </w:tblPr>
      <w:tr>
        <w:tc><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>NPI:</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>{npi}</w:t></w:r></w:p></w:tc>
      </w:tr>
      <w:tr>
        <w:tc><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Nom:</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>{nom}</w:t></w:r></w:p></w:tc>
      </w:tr>
      <w:tr>
        <w:tc><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Prénom(s):</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>{prenom}</w:t></w:r></w:p></w:tc>
      </w:tr>
      <w:tr>
        <w:tc><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Date de naissance:</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>{dateNaissance}</w:t></w:r></w:p></w:tc>
      </w:tr>
      <w:tr>
        <w:tc><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Lieu de naissance:</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>{lieuNaissance}</w:t></w:r></w:p></w:tc>
      </w:tr>
      <w:tr>
        <w:tc><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Sexe:</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>{sexe}</w:t></w:r></w:p></w:tc>
      </w:tr>
      <w:tr>
        <w:tc><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Nationalité:</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>{nationalite}</w:t></w:r></w:p></w:tc>
      </w:tr>
    </w:tbl>
    
    <w:p><w:pPr><w:spacing w:after="200"/></w:pPr></w:p>
    
    <w:p>
      <w:pPr><w:rPr><w:b/><w:sz w:val="24"/></w:rPr></w:pPr>
      <w:r><w:rPr><w:b/><w:sz w:val="24"/></w:rPr><w:t>ADRESSE ET CONTACTS</w:t></w:r>
    </w:p>
    
    <w:tbl>
      <w:tblPr>
        <w:tblW w:w="5000" w:type="pct"/>
        <w:tblBorders>
          <w:top w:val="single" w:sz="4"/>
          <w:left w:val="single" w:sz="4"/>
          <w:bottom w:val="single" w:sz="4"/>
          <w:right w:val="single" w:sz="4"/>
          <w:insideH w:val="single" w:sz="4"/>
          <w:insideV w:val="single" w:sz="4"/>
        </w:tblBorders>
      </w:tblPr>
      <w:tr>
        <w:tc><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Adresse:</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>{adresse}</w:t></w:r></w:p></w:tc>
      </w:tr>
      <w:tr>
        <w:tc><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Ville:</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>{ville}</w:t></w:r></w:p></w:tc>
      </w:tr>
      <w:tr>
        <w:tc><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Quartier:</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>{quartier}</w:t></w:r></w:p></w:tc>
      </w:tr>
      <w:tr>
        <w:tc><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Téléphone:</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>{telephone}</w:t></w:r></w:p></w:tc>
      </w:tr>
      <w:tr>
        <w:tc><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Email:</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>{email}</w:t></w:r></w:p></w:tc>
      </w:tr>
    </w:tbl>
    
    <w:p><w:pPr><w:spacing w:after="200"/></w:pPr></w:p>
    
    <w:p>
      <w:pPr><w:rPr><w:b/><w:sz w:val="24"/></w:rPr></w:pPr>
      <w:r><w:rPr><w:b/><w:sz w:val="24"/></w:rPr><w:t>SITUATION FAMILIALE</w:t></w:r>
    </w:p>
    
    <w:tbl>
      <w:tblPr>
        <w:tblW w:w="5000" w:type="pct"/>
        <w:tblBorders>
          <w:top w:val="single" w:sz="4"/>
          <w:left w:val="single" w:sz="4"/>
          <w:bottom w:val="single" w:sz="4"/>
          <w:right w:val="single" w:sz="4"/>
          <w:insideH w:val="single" w:sz="4"/>
          <w:insideV w:val="single" w:sz="4"/>
        </w:tblBorders>
      </w:tblPr>
      <w:tr>
        <w:tc><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Situation matrimoniale:</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>{situationMatrimoniale}</w:t></w:r></w:p></w:tc>
      </w:tr>
      <w:tr>
        <w:tc><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Nombre d'enfants:</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>{nombreEnfants}</w:t></w:r></w:p></w:tc>
      </w:tr>
    </w:tbl>
    
    <w:p><w:pPr><w:spacing w:after="200"/></w:pPr></w:p>
    
    <w:p>
      <w:pPr><w:rPr><w:b/><w:sz w:val="24"/></w:rPr></w:pPr>
      <w:r><w:rPr><w:b/><w:sz w:val="24"/></w:rPr><w:t>PROFESSION ET DIPLÔMES</w:t></w:r>
    </w:p>
    
    <w:tbl>
      <w:tblPr>
        <w:tblW w:w="5000" w:type="pct"/>
        <w:tblBorders>
          <w:top w:val="single" w:sz="4"/>
          <w:left w:val="single" w:sz="4"/>
          <w:bottom w:val="single" w:sz="4"/>
          <w:right w:val="single" w:sz="4"/>
          <w:insideH w:val="single" w:sz="4"/>
          <w:insideV w:val="single" w:sz="4"/>
        </w:tblBorders>
      </w:tblPr>
      <w:tr>
        <w:tc><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Profession:</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>{profession}</w:t></w:r></w:p></w:tc>
      </w:tr>
    </w:tbl>
    
    <w:p><w:pPr><w:spacing w:after="400"/></w:pPr></w:p>
    
    <w:p>
      <w:pPr><w:rPr><w:b/><w:sz w:val="24"/></w:rPr></w:pPr>
      <w:r><w:rPr><w:b/><w:sz w:val="24"/></w:rPr><w:t>SIGNATURES</w:t></w:r>
    </w:p>
    
    <w:tbl>
      <w:tblPr>
        <w:tblW w:w="5000" w:type="pct"/>
      </w:tblPr>
      <w:tr>
        <w:tc><w:p><w:r><w:t>Signature du demandeur:</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>Date: ______________</w:t></w:r></w:p></w:tc>
      </w:tr>
      <w:tr>
        <w:tc><w:p><w:r><w:t> </w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t> </w:t></w:r></w:p></w:tc>
      </w:tr>
      <w:tr>
        <w:tc><w:p><w:r><w:t>Signature de l'agent:</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>Date: ______________</w:t></w:r></w:p></w:tc>
      </w:tr>
    </w:tbl>
    
    <w:p><w:pPr><w:spacing w:after="400"/></w:pPr></w:p>
    
    <w:p>
      <w:pPr><w:jc w:val="center"/></w:pPr>
      <w:r><w:t>═══════════════════════════════════════</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:jc w:val="center"/></w:pPr>
      <w:r><w:t>Document généré automatiquement le {dateGeneration}</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:jc w:val="center"/></w:pPr>
      <w:r><w:t>═══════════════════════════════════════</w:t></w:r>
    </w:p>
    
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/>
    </w:sectPr>
  </w:body>
</w:document>`);
  
  return zip;
}

/**
 * Create Word document
 */
async function createWordDocument(data, logoBuffer, flagBuffer, photoBuffer) {
  try {
    // Create base template
    const zip = createBaseTemplate();
    
    // Generate buffer from template
    const templateBuffer = zip.generate({ type: 'nodebuffer' });
    
    // Load template with docxtemplater
    const loadedZip = new PizZip(templateBuffer);
    const doc = new Docxtemplater(loadedZip, {
      paragraphLoop: true,
      linebreaks: true,
    });
    
    // Prepare data with default values
    const templateData = {
      npi: data.npi || 'N/A',
      nom: data.nom || 'N/A',
      prenom: data.prenom || 'N/A',
      dateNaissance: data.dateNaissance || 'N/A',
      lieuNaissance: data.lieuNaissance || 'N/A',
      sexe: data.sexe || 'N/A',
      nationalite: data.nationalite || 'N/A',
      adresse: data.adresse || 'N/A',
      ville: data.ville || 'N/A',
      quartier: data.quartier || 'N/A',
      telephone: data.telephone || 'N/A',
      email: data.email || 'N/A',
      situationMatrimoniale: data.situationMatrimoniale || 'N/A',
      nombreEnfants: data.nombreEnfants || 'N/A',
      profession: data.profession || 'N/A',
      dateGeneration: new Date().toLocaleDateString('fr-FR'),
    };
    
    // Render document with data
    doc.render(templateData);
    
    // Generate final buffer
    const buffer = doc.getZip().generate({
      type: 'nodebuffer',
      compression: 'DEFLATE',
    });
    
    return buffer;
    
  } catch (error) {
    console.error('Error creating Word document:', error);
    throw error;
  }
}

module.exports = {
  extractSubmissionData,
  createWordDocument,
};
