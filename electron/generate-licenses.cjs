const { getMachineId, generateLicenseKey, generatePermanentLicense, generateLicenseBatch } = require('./license-manager.cjs');
const fs = require('fs').promises;
const path = require('path');

/**
 * ARCHWAY SARL - License Key Generator
 * Générateur de clés de licence pour KoboCollect Photo Downloader
 */

async function main() {
  console.log('='.repeat(80));
  console.log('ARCHWAY SARL - Générateur de Clés de Licence');
  console.log('KoboCollect Photo Downloader');
  console.log('='.repeat(80));
  console.log();
  
  // Générer l'ID de cette machine
  const thisMachineId = getMachineId();
  console.log('Machine ID de cet ordinateur:');
  console.log(thisMachineId);
  console.log();
  console.log('-'.repeat(80));
  console.log();
  
  // Générer une licence pour cette machine (permanente)
  console.log('1. LICENCE POUR CET ORDINATEUR (Permanente):');
  const thisLicense = generatePermanentLicense(thisMachineId);
  console.log(thisLicense);
  console.log();
  console.log('-'.repeat(80));
  console.log();
  
  // Générer une licence pour cette machine (1 an)
  console.log('2. LICENCE POUR CET ORDINATEUR (1 an):');
  const thisLicense1Year = generateLicenseKey(thisMachineId, 365);
  console.log(thisLicense1Year);
  console.log();
  console.log('-'.repeat(80));
  console.log();
  
  // Générer 10 licences pour d'autres machines (1 an)
  console.log('3. BATCH DE 10 LICENCES (1 an chacune):');
  console.log('(Ces licences sont pour des machines différentes - à distribuer)');
  console.log();
  
  const licenses1Year = generateLicenseBatch(10, 365);
  licenses1Year.forEach((lic, index) => {
    console.log(`Licence #${index + 1}:`);
    console.log(`Machine ID: ${lic.machineId}`);
    console.log(`Clé: ${lic.licenseKey}`);
    console.log();
  });
  
  console.log('-'.repeat(80));
  console.log();
  
  // Générer 5 licences permanentes pour d'autres machines
  console.log('4. BATCH DE 5 LICENCES PERMANENTES:');
  console.log('(Ces licences sont valides 100 ans - pour clients premium)');
  console.log();
  
  const licensesPermanent = [];
  for (let i = 0; i < 5; i++) {
    const crypto = require('crypto');
    const demoMachineId = crypto.randomBytes(16).toString('hex').substring(0, 32).toUpperCase();
    const licenseKey = generatePermanentLicense(demoMachineId);
    licensesPermanent.push({
      machineId: demoMachineId,
      licenseKey: licenseKey
    });
  }
  
  licensesPermanent.forEach((lic, index) => {
    console.log(`Licence Permanente #${index + 1}:`);
    console.log(`Machine ID: ${lic.machineId}`);
    console.log(`Clé: ${lic.licenseKey}`);
    console.log();
  });
  
  console.log('-'.repeat(80));
  console.log();
  
  // Sauvegarder dans un fichier
  const outputData = {
    generatedAt: new Date().toISOString(),
    currentMachine: {
      machineId: thisMachineId,
      permanentLicense: thisLicense,
      oneYearLicense: thisLicense1Year
    },
    batch1Year: licenses1Year,
    batchPermanent: licensesPermanent
  };
  
  const outputPath = path.join(__dirname, '..', 'LICENSE_KEYS.json');
  await fs.writeFile(outputPath, JSON.stringify(outputData, null, 2), 'utf8');
  
  console.log('✓ Toutes les licences ont été sauvegardées dans:');
  console.log(outputPath);
  console.log();
  console.log('='.repeat(80));
  console.log('INSTRUCTIONS:');
  console.log('='.repeat(80));
  console.log('1. Pour activer l\'application sur CET ordinateur:');
  console.log('   - Utilisez la "Licence Permanente" ci-dessus');
  console.log('2. Pour distribuer à des clients:');
  console.log('   - Demandez leur Machine ID (affiché dans l\'écran de licence)');
  console.log('   - Générez une nouvelle licence avec leur Machine ID');
  console.log('   - Envoyez-leur UNIQUEMENT la clé de licence');
  console.log('3. Les licences du batch sont pré-générées:');
  console.log('   - Notez le Machine ID correspondant à chaque licence');
  console.log('   - Ces licences ne fonctionneront QUE sur la machine correspondante');
  console.log('='.repeat(80));
}

// Exécuter le générateur
main().catch(console.error);
