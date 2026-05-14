const crypto = require('crypto');
const os = require('os');
const { execSync } = require('child_process');

/**
 * ARCHWAY SARL - License Management System
 * Système de gestion des licences pour KoboCollect Photo Downloader
 */

// Clé secrète pour le chiffrement (À GARDER SECRÈTE!)
const SECRET_KEY = 'ARCHWAY-SARL-2025-KOBOCOLLECT-SECRET-KEY-DO-NOT-SHARE';

/**
 * Génère un ID machine unique basé sur le matériel
 * Cet ID est unique pour chaque ordinateur
 */
function getMachineId() {
  try {
    let machineId = '';
    
    // 1. CPU ID
    const cpus = os.cpus();
    if (cpus && cpus.length > 0) {
      machineId += cpus[0].model;
    }
    
    // 2. Hostname
    machineId += os.hostname();
    
    // 3. MAC Address (plus fiable)
    const networkInterfaces = os.networkInterfaces();
    for (const interfaceName in networkInterfaces) {
      const interfaces = networkInterfaces[interfaceName];
      for (const iface of interfaces) {
        if (iface.mac && iface.mac !== '00:00:00:00:00:00') {
          machineId += iface.mac;
          break;
        }
      }
    }
    
    // 4. Platform et architecture
    machineId += os.platform() + os.arch();
    
    // Créer un hash SHA-256 de l'ID machine
    const hash = crypto.createHash('sha256').update(machineId).digest('hex');
    
    // Retourner les 32 premiers caractères (suffisant pour l'unicité)
    return hash.substring(0, 32).toUpperCase();
  } catch (error) {
    console.error('Erreur lors de la génération du Machine ID:', error);
    // Fallback: utiliser des informations basiques
    const fallback = os.hostname() + os.platform() + os.arch();
    return crypto.createHash('sha256').update(fallback).digest('hex').substring(0, 32).toUpperCase();
  }
}

/**
 * Génère une clé de licence pour un Machine ID spécifique
 */
function generateLicenseKey(machineId, expirationDays = 365) {
  const expirationDate = new Date();
  expirationDate.setDate(expirationDate.getDate() + expirationDays);
  
  // Format de la licence: MACHINEID|EXPIRATION|CHECKSUM
  const licenseData = `${machineId}|${expirationDate.getTime()}`;
  
  // Créer un checksum avec la clé secrète
  const checksum = crypto
    .createHmac('sha256', SECRET_KEY)
    .update(licenseData)
    .digest('hex')
    .substring(0, 16)
    .toUpperCase();
  
  // Format final: XXXX-XXXX-XXXX-XXXX-XXXX-XXXX
  const fullKey = `${machineId}-${expirationDate.getTime()}-${checksum}`;
  
  // Formater en blocs de 4 caractères
  const formattedKey = fullKey.match(/.{1,4}/g).join('-');
  
  return formattedKey;
}

/**
 * Valide une clé de licence
 */
function validateLicenseKey(licenseKey, machineId) {
  try {
    // Retirer les tirets
    const cleanKey = licenseKey.replace(/-/g, '');
    
    // Extraire les parties
    const keyMachineId = cleanKey.substring(0, 32);
    const keyExpiration = cleanKey.substring(32, cleanKey.length - 16);
    const keyChecksum = cleanKey.substring(cleanKey.length - 16);
    
    // Vérifier que le Machine ID correspond
    if (keyMachineId !== machineId) {
      return {
        valid: false,
        reason: 'Cette licence n\'est pas valide pour cet ordinateur. Contactez ARCHWAY SARL.'
      };
    }
    
    // Vérifier le checksum
    const licenseData = `${keyMachineId}|${keyExpiration}`;
    const expectedChecksum = crypto
      .createHmac('sha256', SECRET_KEY)
      .update(licenseData)
      .digest('hex')
      .substring(0, 16)
      .toUpperCase();
    
    if (keyChecksum !== expectedChecksum) {
      return {
        valid: false,
        reason: 'Clé de licence invalide ou corrompue.'
      };
    }
    
    // Vérifier l'expiration
    const expirationDate = new Date(parseInt(keyExpiration));
    const now = new Date();
    
    if (now > expirationDate) {
      return {
        valid: false,
        reason: `Licence expirée le ${expirationDate.toLocaleDateString('fr-FR')}. Contactez ARCHWAY SARL pour renouveler.`
      };
    }
    
    // Calculer les jours restants
    const daysRemaining = Math.ceil((expirationDate - now) / (1000 * 60 * 60 * 24));
    
    return {
      valid: true,
      expirationDate: expirationDate,
      daysRemaining: daysRemaining
    };
  } catch (error) {
    console.error('Erreur lors de la validation de la licence:', error);
    return {
      valid: false,
      reason: 'Erreur lors de la validation de la licence.'
    };
  }
}

/**
 * Génère une licence permanente (sans expiration)
 */
function generatePermanentLicense(machineId) {
  // Utiliser une date très lointaine (100 ans)
  const expirationDate = new Date();
  expirationDate.setFullYear(expirationDate.getFullYear() + 100);
  
  const licenseData = `${machineId}|${expirationDate.getTime()}`;
  const checksum = crypto
    .createHmac('sha256', SECRET_KEY)
    .update(licenseData)
    .digest('hex')
    .substring(0, 16)
    .toUpperCase();
  
  const fullKey = `${machineId}-${expirationDate.getTime()}-${checksum}`;
  const formattedKey = fullKey.match(/.{1,4}/g).join('-');
  
  return formattedKey;
}

/**
 * Génère un ensemble de licences pour démonstration
 */
function generateLicenseBatch(count = 10, expirationDays = 365) {
  const licenses = [];
  
  for (let i = 0; i < count; i++) {
    // Générer un faux Machine ID pour les licences de démo
    const demoMachineId = crypto.randomBytes(16).toString('hex').substring(0, 32).toUpperCase();
    const licenseKey = generateLicenseKey(demoMachineId, expirationDays);
    
    licenses.push({
      machineId: demoMachineId,
      licenseKey: licenseKey,
      expirationDays: expirationDays
    });
  }
  
  return licenses;
}

module.exports = {
  getMachineId,
  generateLicenseKey,
  validateLicenseKey,
  generatePermanentLicense,
  generateLicenseBatch
};
