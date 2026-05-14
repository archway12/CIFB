const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const ElectronStore = require('electron-store');
const JSZip = require('jszip');
const fs = require('fs').promises;

// Import license and auth managers
const licenseManager = require('./license-manager.cjs');
const authManager = require('./auth-manager.cjs');

// Initialize electron-store for persistent configuration
const store = new ElectronStore();

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.cjs')
    },
    title: 'KoboCollect Photo Downloader'
  });

  // In development, load from Vite dev server
  // In production, load from built files
  const isDev = !app.isPackaged;
  
  console.log('=== ELECTRON DEBUG INFO ===');
  console.log('isDev:', isDev);
  console.log('app.isPackaged:', app.isPackaged);
  console.log('__dirname:', __dirname);
  console.log('app.getAppPath():', app.getAppPath());
  console.log('process.resourcesPath:', process.resourcesPath);
  
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    // Always open DevTools to debug
    mainWindow.webContents.openDevTools();
    
    // Use app.getAppPath() for reliable path resolution in packaged app
    const indexPath = path.join(app.getAppPath(), 'dist', 'index.html');
    console.log('Loading from:', indexPath);
    
    // Check if file exists (for debugging)
    const fs = require('fs');
    console.log('File exists:', fs.existsSync(indexPath));
    if (fs.existsSync(indexPath)) {
      console.log('Loading file...');
      mainWindow.loadFile(indexPath);
    } else {
      console.error('ERROR: index.html not found at:', indexPath);
      // Try alternative path
      const altPath = path.join(process.resourcesPath, 'app.asar', 'dist', 'index.html');
      console.log('Trying alternative path:', altPath);
      console.log('Alt file exists:', fs.existsSync(altPath));
      if (fs.existsSync(altPath)) {
        mainWindow.loadFile(altPath);
      }
    }
  }

  // Log any loading errors
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
    console.error('Failed to load:', errorCode, errorDescription);
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});

// ==================== IPC Handlers ====================

// Save configuration to local storage
ipcMain.handle('save-config', async (event, config) => {
  try {
    store.set('koboConfig', config);
    return { success: true };
  } catch (error) {
    console.error('Error saving config:', error);
    return { success: false, error: error.message };
  }
});

// Load configuration from local storage
ipcMain.handle('load-config', async () => {
  try {
    const config = store.get('koboConfig', {});
    return { success: true, config };
  } catch (error) {
    console.error('Error loading config:', error);
    return { success: false, error: error.message };
  }
});

// Test KoboCollect connection
ipcMain.handle('test-kobo', async (event, { koboToken, koboUrl }) => {
  try {
    if (!koboToken || !koboUrl) {
      return { success: false, error: 'Token et URL requis' };
    }

    console.log(`Testing KoboCollect connection to: ${koboUrl}`);

    const response = await fetch(`${koboUrl}/api/v2/assets/`, {
      headers: {
        Authorization: `Token ${koboToken}`,
      },
    });

    if (response.ok) {
      const data = await response.json();
      console.log(`KoboCollect connection successful. Found ${data.count || 0} assets`);
      return { 
        success: true, 
        message: 'Connexion réussie',
        assetsCount: data.count || 0 
      };
    } else {
      const errorText = await response.text();
      console.log(`KoboCollect connection failed: ${response.status} - ${errorText}`);
      return { 
        success: false, 
        error: `Erreur ${response.status}: Vérifiez votre token et URL` 
      };
    }
  } catch (error) {
    console.error('KoboCollect test error:', error);
    return { 
      success: false, 
      error: `Erreur de connexion: ${error.message}` 
    };
  }
});

// Get KoboCollect forms list
ipcMain.handle('get-forms', async (event, { koboToken, koboUrl }) => {
  try {
    if (!koboToken || !koboUrl) {
      return { success: false, error: 'Token et URL requis' };
    }

    console.log(`Fetching forms from: ${koboUrl}`);

    const response = await fetch(`${koboUrl}/api/v2/assets/`, {
      headers: {
        Authorization: `Token ${koboToken}`,
      },
    });

    if (response.ok) {
      const data = await response.json();
      const formsList = data.results.filter(asset => asset.asset_type === 'survey');
      console.log(`Found ${formsList.length} forms`);
      return { 
        success: true, 
        forms: formsList 
      };
    } else {
      const errorText = await response.text();
      console.log(`Failed to fetch forms: ${response.status} - ${errorText}`);
      return { 
        success: false, 
        error: `Erreur ${response.status}: Impossible de récupérer les formulaires` 
      };
    }
  } catch (error) {
    console.error('Get forms error:', error);
    return { 
      success: false, 
      error: `Erreur: ${error.message}` 
    };
  }
});

// Get submissions for a form
ipcMain.handle('get-submissions', async (event, { koboToken, koboUrl, formUid }) => {
  try {
    if (!koboToken || !koboUrl || !formUid) {
      return { success: false, error: 'Paramètres requis manquants' };
    }

    console.log(`Fetching submissions for form: ${formUid}`);

    const submissionsUrl = `${koboUrl}/api/v2/assets/${formUid}/data/?format=json`;
    const response = await fetch(submissionsUrl, {
      headers: {
        Authorization: `Token ${koboToken}`,
      },
    });

    if (response.ok) {
      const data = await response.json();
      console.log(`Found ${data.results?.length || 0} submissions`);
      return { 
        success: true, 
        submissions: data.results || [] 
      };
    } else {
      const errorText = await response.text();
      console.log(`Failed to fetch submissions: ${response.status} - ${errorText}`);
      return { 
        success: false, 
        error: `Erreur ${response.status}: Impossible de récupérer les soumissions` 
      };
    }
  } catch (error) {
    console.error('Get submissions error:', error);
    return { 
      success: false, 
      error: `Erreur: ${error.message}` 
    };
  }
});

// Fetch KoboCollect data (generic method for any form)
ipcMain.handle('fetch-kobo-data', async (event, { koboUrl, formId, koboToken }) => {
  try {
    if (!koboToken || !koboUrl || !formId) {
      return { success: false, error: 'Paramètres requis manquants' };
    }

    console.log(`Fetching data for form: ${formId}`);

    const dataUrl = `${koboUrl}/api/v2/assets/${formId}/data/?format=json`;
    const response = await fetch(dataUrl, {
      headers: {
        Authorization: `Token ${koboToken}`,
      },
    });

    if (response.ok) {
      const json = await response.json();
      const data = json.results || [];
      console.log(`Fetched ${data.length} records from form ${formId}`);
      return { 
        success: true, 
        data 
      };
    } else {
      const errorText = await response.text();
      console.log(`Failed to fetch data: ${response.status} - ${errorText}`);
      return { 
        success: false, 
        error: `Erreur ${response.status}: Impossible de récupérer les données` 
      };
    }
  } catch (error) {
    console.error('Fetch Kobo data error:', error);
    return { 
      success: false, 
      error: `Erreur: ${error.message}` 
    };
  }
});

// Generate and download ZIP with custom photo field selection
ipcMain.handle('generate-zip-with-options', async (event, { koboToken, koboUrl, formUid, photoFields, photoFieldMappings }) => {
  try {
    if (!koboToken || !koboUrl || !formUid || !photoFields || photoFields.length === 0) {
      return { success: false, error: 'Paramètres requis manquants' };
    }

    console.log(`Generating ZIP for form: ${formUid} with ${photoFields.length} selected photo fields`);
    if (photoFieldMappings) {
      console.log(`Custom file name mappings:`, photoFieldMappings);
    }

    // 1. Fetch submissions
    const submissionsUrl = `${koboUrl}/api/v2/assets/${formUid}/data/?format=json`;
    const submissionsResponse = await fetch(submissionsUrl, {
      headers: {
        Authorization: `Token ${koboToken}`,
      },
    });

    if (!submissionsResponse.ok) {
      const errorText = await submissionsResponse.text();
      console.log(`Failed to fetch submissions: ${submissionsResponse.status} - ${errorText}`);
      return { 
        success: false, 
        error: `Erreur ${submissionsResponse.status}: Impossible de récupérer les soumissions` 
      };
    }

    const submissionsData = await submissionsResponse.json();
    const submissions = submissionsData.results || [];
    
    console.log(`Found ${submissions.length} submissions`);

    if (submissions.length === 0) {
      return { success: false, error: 'Aucune soumission trouvée' };
    }

    // Create ZIP
    const zip = new JSZip();
    
    let photosDownloaded = 0;
    const npiFolders = new Set();

    // 2. Process each submission
    for (let i = 0; i < submissions.length; i++) {
      const submission = submissions[i];
      
      // Send progress update
      mainWindow.webContents.send('zip-progress', {
        current: i + 1,
        total: submissions.length,
        message: `Traitement de la soumission ${i + 1}/${submissions.length}...`
      });
      
      // Find NPI field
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
      
      if (!npi) {
        console.log(`Submission ${submission._id} has no NPI field, skipping`);
        continue;
      }

      console.log(`Processing submission ${i + 1}/${submissions.length} for NPI: ${npi}`);
      
      npiFolders.add(npi);
      
      // Find photo attachments that match selected fields
      const attachments = submission._attachments || [];
      const selectedAttachments = attachments.filter(att => 
        att.mimetype && att.mimetype.startsWith('image/') &&
        att.question_xpath && photoFields.includes(att.question_xpath)
      );

      if (selectedAttachments.length === 0) {
        console.log(`No selected photos found for NPI: ${npi}`);
        continue;
      }

      // Download each selected photo
      for (const attachment of selectedAttachments) {
        try {
          // Use medium or full size URL for better quality
          const photoUrl = attachment.download_medium_url ||
                         attachment.download_url || 
                         attachment.download_large_url;
          
          if (!photoUrl) {
            console.log(`No download URL for attachment: ${attachment.filename}`);
            continue;
          }

          console.log(`Downloading: ${attachment.filename}`);

          const photoResponse = await fetch(photoUrl, {
            headers: {
              Authorization: `Token ${koboToken}`,
            },
          });

          if (!photoResponse.ok) {
            console.log(`Failed to download photo: ${attachment.filename}`);
            continue;
          }

          const photoBuffer = await photoResponse.arrayBuffer();
          
          // Determine photo name: use custom mapping if available, otherwise extract from xpath
          let photoName = attachment.filename;
          if (attachment.question_xpath) {
            const xpath = attachment.question_xpath;
            const ext = attachment.filename.split('.').pop() || 'jpg';
            
            // Check if there's a custom mapping for this field
            if (photoFieldMappings && photoFieldMappings[xpath]) {
              photoName = `${photoFieldMappings[xpath]}.${ext}`;
              console.log(`Using custom name: ${photoName}`);
            } else {
              // Use default: extract field name from xpath
              const xpathParts = xpath.split('/');
              const fieldName = xpathParts[xpathParts.length - 1];
              photoName = `${fieldName}.${ext}`;
            }
          }
          
          // Add to ZIP
          const folderPath = `Kobo_photos/${npi}/${photoName}`;
          zip.file(folderPath, photoBuffer);
          
          photosDownloaded++;
          console.log(`Added to ZIP: ${folderPath}`);
          
        } catch (error) {
          console.error(`Error downloading ${attachment.filename}:`, error);
        }
      }
    }

    if (photosDownloaded === 0) {
      return { success: false, error: 'Aucune photo trouvée avec les critères sélectionnés' };
    }

    // 3. Generate ZIP file
    console.log(`Generating ZIP with ${photosDownloaded} photos`);
    mainWindow.webContents.send('zip-progress', {
      current: submissions.length,
      total: submissions.length,
      message: 'Génération du fichier ZIP...'
    });

    const zipBuffer = await zip.generateAsync({ 
      type: 'nodebuffer',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 }
    });
    
    // 4. Ask user where to save the file
    const { filePath, canceled } = await dialog.showSaveDialog(mainWindow, {
      title: 'Enregistrer le fichier ZIP',
      defaultPath: `kobo-photos-${new Date().toISOString().split('T')[0]}.zip`,
      filters: [
        { name: 'Fichiers ZIP', extensions: ['zip'] }
      ]
    });

    if (canceled || !filePath) {
      return { success: false, error: 'Sauvegarde annulée' };
    }

    // 5. Save ZIP to disk
    await fs.writeFile(filePath, zipBuffer);
    
    console.log(`ZIP file saved to: ${filePath}`);

    return { 
      success: true, 
      photosDownloaded,
      npiFolders: npiFolders.size,
      filePath
    };

  } catch (error) {
    console.error('Generate ZIP with options error:', error);
    return { 
      success: false, 
      error: `Erreur: ${error.message}` 
    };
  }
});

// Generate Word documents with mailmerge
ipcMain.handle('generate-word-documents', async (event, { submissions, logoBase64, flagBase64, koboToken, koboUrl }) => {
  try {
    if (!submissions || submissions.length === 0) {
      return { success: false, error: 'Aucune soumission fournie' };
    }

    console.log(`Generating Word documents for ${submissions.length} submissions`);

    // Load the word generator module
    const wordGenerator = require('./word-generator.cjs');
    
    // Create ZIP for all documents
    const zip = new JSZip();
    let filesGenerated = 0;

    // Convert base64 images to buffers
    const logoBuffer = logoBase64 ? Buffer.from(logoBase64, 'base64') : null;
    const flagBuffer = flagBase64 ? Buffer.from(flagBase64, 'base64') : null;

    // Helper function to download photo
    const downloadPhoto = async (photoUrl) => {
      try {
        if (!photoUrl) return null;
        
        const response = await fetch(photoUrl, {
          headers: {
            Authorization: `Token ${koboToken}`,
          },
        });

        if (!response.ok) return null;
        
        const arrayBuffer = await response.arrayBuffer();
        return Buffer.from(arrayBuffer);
      } catch (error) {
        console.error('Error downloading photo:', error);
        return null;
      }
    };

    // Helper function to get NPI
    const getNPI = (submission) => {
      return wordGenerator.extractSubmissionData(submission).npi;
    };

    // Process each submission
    for (let i = 0; i < submissions.length; i++) {
      const submission = submissions[i];
      
      try {
        // DEBUG: Show submission structure
        console.log('\n=== RAW SUBMISSION STRUCTURE (first 3 keys) ===');
        let keyCount = 0;
        for (const key in submission) {
          if (!key.startsWith('_') && keyCount < 5) {
            const value = submission[key];
            if (typeof value === 'object' && value !== null) {
              console.log(`${key}: {`, Object.keys(value).slice(0, 3).join(', '), '...}');
            } else {
              console.log(`${key}:`, value);
            }
            keyCount++;
          }
        }
        
        // Extract all data from submission
        const data = wordGenerator.extractSubmissionData(submission);
        
        console.log(`\n=== Submission ${i + 1}/${submissions.length} ===`);
        console.log('Extracted data:', JSON.stringify(data, null, 2));
        
        if (!data.npi) {
          console.log('⚠️  No NPI found, skipping submission');
          continue;
        }

        // Get photo from attachments
        let photoBuffer = null;
        const attachments = submission._attachments || [];
        
        console.log(`Found ${attachments.length} attachments`);
        
        // Look for identity photo
        const identityPhoto = attachments.find(att => 
          att.mimetype && att.mimetype.startsWith('image/') && 
          (att.question_xpath?.includes('photo') || 
           att.question_xpath?.includes('identite') || 
           att.question_xpath?.includes('identity') ||
           att.filename?.includes('photo'))
        );

        if (identityPhoto) {
          console.log(`Found identity photo: ${identityPhoto.filename}`);
          const photoUrl = identityPhoto.download_medium_url || 
                          identityPhoto.download_url || 
                          identityPhoto.download_large_url;
          photoBuffer = await downloadPhoto(photoUrl);
          if (photoBuffer) {
            console.log(`✓ Identity photo downloaded (${photoBuffer.length} bytes)`);
          }
        } else {
          console.log('No identity photo found in attachments');
        }

        // Create Word document
        const docxBuffer = await wordGenerator.createWordDocument(
          data,
          logoBuffer,
          flagBuffer,
          photoBuffer
        );

        // Create filename and add to main ZIP
        const fileName = `Fiche_${data.npi}_${data.nom}_${data.prenom}.docx`.replace(/[^a-zA-Z0-9_\-\.]/g, '_');
        zip.file(fileName, docxBuffer);
        
        filesGenerated++;
        console.log(`✓ Generated document ${i + 1}/${submissions.length}: ${fileName}`);

      } catch (error) {
        console.error(`❌ Error generating document for submission ${i + 1}:`, error);
      }
    }

    if (filesGenerated === 0) {
      return { success: false, error: 'Aucun document généré. Vérifiez les logs Electron pour plus de détails.' };
    }

    // Generate ZIP
    console.log(`\n=== Creating ZIP with ${filesGenerated} documents ===`);
    const zipBuffer = await zip.generateAsync({ 
      type: 'nodebuffer',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 }
    });

    // Ask user where to save
    const defaultFileName = `Fiches_Identification_${new Date().toISOString().split('T')[0]}.zip`;
    const { filePath, canceled } = await dialog.showSaveDialog(mainWindow, {
      title: 'Enregistrer les fiches d\'identification',
      defaultPath: defaultFileName,
      filters: [
        { name: 'Fichiers ZIP', extensions: ['zip'] }
      ]
    });

    if (canceled || !filePath) {
      return { success: false, error: 'Sauvegarde annulée' };
    }

    // Save to disk
    await fs.writeFile(filePath, zipBuffer);
    
    console.log(`✓ ZIP saved to: ${filePath}`);

    return { 
      success: true, 
      filesGenerated,
      fileName: path.basename(filePath),
      filePath
    };

  } catch (error) {
    console.error('❌ Generate Word documents error:', error);
    return { 
      success: false, 
      error: `Erreur: ${error.message}` 
    };
  }
});

// ==================== Authentication Handlers ====================

// Login
ipcMain.handle('login', async (event, username, password) => {
  try {
    console.log(`Login attempt for user: ${username}`);
    const result = authManager.authenticateUser(username, password);
    if (result.success) {
      console.log(`✓ User ${username} logged in successfully`);
    } else {
      console.log(`✗ Login failed for user ${username}: ${result.message}`);
    }
    return result;
  } catch (error) {
    console.error('Login error:', error);
    return { success: false, message: 'Erreur lors de la connexion' };
  }
});

// Check session
ipcMain.handle('check-session', async () => {
  try {
    const isActive = authManager.isSessionActive();
    if (isActive) {
      const user = authManager.getCurrentUser();
      return { success: true, active: true, user };
    }
    return { success: true, active: false };
  } catch (error) {
    console.error('Check session error:', error);
    return { success: false, active: false };
  }
});

// Logout
ipcMain.handle('logout', async () => {
  try {
    return authManager.logout();
  } catch (error) {
    console.error('Logout error:', error);
    return { success: false };
  }
});

// Change password
ipcMain.handle('change-password', async (event, username, oldPassword, newPassword) => {
  try {
    return authManager.changePassword(username, oldPassword, newPassword);
  } catch (error) {
    console.error('Change password error:', error);
    return { success: false, message: 'Erreur lors du changement de mot de passe' };
  }
});

// ==================== License Handlers ====================

// Get machine ID
ipcMain.handle('get-machine-id', async () => {
  try {
    const machineId = licenseManager.getMachineId();
    console.log(`Machine ID: ${machineId}`);
    return { success: true, machineId };
  } catch (error) {
    console.error('Get machine ID error:', error);
    return { success: false, error: error.message };
  }
});

// Check license
ipcMain.handle('check-license', async () => {
  try {
    const machineId = licenseManager.getMachineId();
    const storedLicense = store.get('licenseKey');
    
    if (!storedLicense) {
      return {
        success: true,
        valid: false,
        machineId,
        reason: 'Aucune licence activée. Veuillez entrer une clé de licence.'
      };
    }
    
    const validation = licenseManager.validateLicenseKey(storedLicense, machineId);
    
    return {
      success: true,
      machineId,
      ...validation
    };
  } catch (error) {
    console.error('Check license error:', error);
    return { 
      success: false,
      valid: false,
      error: error.message 
    };
  }
});

// Activate license
ipcMain.handle('activate-license', async (event, licenseKey) => {
  try {
    const machineId = licenseManager.getMachineId();
    const validation = licenseManager.validateLicenseKey(licenseKey, machineId);
    
    if (validation.valid) {
      // Store the license key
      store.set('licenseKey', licenseKey);
      console.log(`✓ License activated for machine: ${machineId}`);
      
      return {
        success: true,
        valid: true,
        message: 'Licence activée avec succès',
        expirationDate: validation.expirationDate,
        daysRemaining: validation.daysRemaining
      };
    } else {
      console.log(`✗ Invalid license key: ${validation.reason}`);
      return {
        success: false,
        valid: false,
        message: validation.reason
      };
    }
  } catch (error) {
    console.error('Activate license error:', error);
    return { 
      success: false,
      valid: false,
      message: 'Erreur lors de l\'activation de la licence' 
    };
  }
});

// Deactivate license (admin only)
ipcMain.handle('deactivate-license', async () => {
  try {
    store.delete('licenseKey');
    console.log('License deactivated');
    return { success: true, message: 'Licence désactivée' };
  } catch (error) {
    console.error('Deactivate license error:', error);
    return { success: false, message: 'Erreur lors de la désactivation' };
  }
});