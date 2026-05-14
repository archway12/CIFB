import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";

const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-d8cc8b50/health", (c) => {
  return c.json({ status: "ok" });
});

// Test KoboCollect connection
app.post("/make-server-d8cc8b50/test-kobo", async (c) => {
  try {
    const { koboToken, koboUrl } = await c.req.json();

    if (!koboToken || !koboUrl) {
      console.log("Missing KoboCollect credentials");
      return c.json({ success: false, error: "Token et URL requis" }, 400);
    }

    console.log(`Testing KoboCollect connection to: ${koboUrl}`);

    // Try to fetch assets list
    const response = await fetch(`${koboUrl}/api/v2/assets/`, {
      headers: {
        Authorization: `Token ${koboToken}`,
      },
    });

    if (response.ok) {
      const data = await response.json();
      console.log(`KoboCollect connection successful. Found ${data.count || 0} assets`);
      return c.json({ 
        success: true, 
        message: "Connexion réussie",
        assetsCount: data.count || 0 
      });
    } else {
      const errorText = await response.text();
      console.log(`KoboCollect connection failed: ${response.status} - ${errorText}`);
      return c.json({ 
        success: false, 
        error: `Erreur ${response.status}: Vérifiez votre token et URL` 
      }, 401);
    }
  } catch (error) {
    console.log(`KoboCollect test error: ${error}`);
    return c.json({ 
      success: false, 
      error: `Erreur de connexion: ${error instanceof Error ? error.message : 'Erreur inconnue'}` 
    }, 500);
  }
});

// Get KoboCollect forms list
app.post("/make-server-d8cc8b50/get-forms", async (c) => {
  try {
    const { koboToken, koboUrl } = await c.req.json();

    if (!koboToken || !koboUrl) {
      console.log("Missing KoboCollect credentials");
      return c.json({ success: false, error: "Token et URL requis" }, 400);
    }

    console.log(`Fetching forms from: ${koboUrl}`);

    const response = await fetch(`${koboUrl}/api/v2/assets/`, {
      headers: {
        Authorization: `Token ${koboToken}`,
      },
    });

    if (response.ok) {
      const data = await response.json();
      const formsList = data.results.filter((asset: any) => asset.asset_type === 'survey');
      console.log(`Found ${formsList.length} forms`);
      return c.json({ 
        success: true, 
        forms: formsList 
      });
    } else {
      const errorText = await response.text();
      console.log(`Failed to fetch forms: ${response.status} - ${errorText}`);
      return c.json({ 
        success: false, 
        error: `Erreur ${response.status}: Impossible de récupérer les formulaires` 
      }, 401);
    }
  } catch (error) {
    console.log(`Get forms error: ${error}`);
    return c.json({ 
      success: false, 
      error: `Erreur: ${error instanceof Error ? error.message : 'Erreur inconnue'}` 
    }, 500);
  }
});

// Get submissions for a form
app.post("/make-server-d8cc8b50/get-submissions", async (c) => {
  try {
    const { koboToken, koboUrl, formUid } = await c.req.json();

    if (!koboToken || !koboUrl || !formUid) {
      console.log("Missing required parameters");
      return c.json({ success: false, error: "Paramètres requis manquants" }, 400);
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
      return c.json({ 
        success: true, 
        submissions: data.results || [] 
      });
    } else {
      const errorText = await response.text();
      console.log(`Failed to fetch submissions: ${response.status} - ${errorText}`);
      return c.json({ 
        success: false, 
        error: `Erreur ${response.status}: Impossible de récupérer les soumissions` 
      }, 401);
    }
  } catch (error) {
    console.log(`Get submissions error: ${error}`);
    return c.json({ 
      success: false, 
      error: `Erreur: ${error instanceof Error ? error.message : 'Erreur inconnue'}` 
    }, 500);
  }
});

// Download a photo from KoboCollect
app.post("/make-server-d8cc8b50/download-photo", async (c) => {
  try {
    const { koboToken, photoUrl } = await c.req.json();

    if (!koboToken || !photoUrl) {
      console.log("Missing required parameters for photo download");
      return c.json({ success: false, error: "Token et URL de la photo requis" }, 400);
    }

    console.log(`Downloading photo from: ${photoUrl}`);

    const response = await fetch(photoUrl, {
      headers: {
        Authorization: `Token ${koboToken}`,
      },
    });

    if (response.ok) {
      const photoBlob = await response.blob();
      const photoBuffer = await photoBlob.arrayBuffer();
      
      // Return the photo as base64 to avoid binary issues
      const base64 = btoa(
        new Uint8Array(photoBuffer).reduce(
          (data, byte) => data + String.fromCharCode(byte),
          ''
        )
      );
      
      return c.json({ 
        success: true, 
        data: base64,
        contentType: response.headers.get('content-type') || 'image/jpeg'
      });
    } else {
      const errorText = await response.text();
      console.log(`Failed to download photo: ${response.status} - ${errorText}`);
      return c.json({ 
        success: false, 
        error: `Erreur ${response.status}: Impossible de télécharger la photo` 
      }, 401);
    }
  } catch (error) {
    console.log(`Download photo error: ${error}`);
    return c.json({ 
      success: false, 
      error: `Erreur: ${error instanceof Error ? error.message : 'Erreur inconnue'}` 
    }, 500);
  }
});

// Generate ZIP file with all photos from a form
app.post("/make-server-d8cc8b50/generate-zip", async (c) => {
  try {
    const { koboToken, koboUrl, formUid } = await c.req.json();

    if (!koboToken || !koboUrl || !formUid) {
      console.log("Missing required parameters for ZIP generation");
      return c.json({ success: false, error: "Paramètres requis manquants" }, 400);
    }

    console.log(`Generating ZIP for form: ${formUid}`);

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
      return c.json({ 
        success: false, 
        error: `Erreur ${submissionsResponse.status}: Impossible de récupérer les soumissions` 
      }, 401);
    }

    const submissionsData = await submissionsResponse.json();
    const submissions = submissionsData.results || [];
    
    console.log(`Found ${submissions.length} submissions`);

    if (submissions.length === 0) {
      return c.json({ success: false, error: "Aucune soumission trouvée" }, 400);
    }

    // Import JSZip dynamically
    const JSZip = (await import("https://esm.sh/jszip@3.10.1")).default;
    const zip = new JSZip();
    
    let photosDownloaded = 0;
    const npiFolders = new Set<string>();

    // 2. Process each submission
    for (let i = 0; i < submissions.length; i++) {
      const submission = submissions[i];
      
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
      
      // Find all photo attachments
      const attachments = submission._attachments || [];
      const photoAttachments = attachments.filter((att: any) => 
        att.mimetype && att.mimetype.startsWith('image/')
      );

      if (photoAttachments.length === 0) {
        console.log(`No photos found for NPI: ${npi}`);
        continue;
      }

      // Download each photo
      for (const attachment of photoAttachments) {
        try {
          // Use medium or full size URL for better quality (instead of small)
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

          const photoBlob = await photoResponse.blob();
          const photoBuffer = await photoBlob.arrayBuffer();
          
          // Extract photo type from question_xpath
          let photoName = attachment.filename;
          if (attachment.question_xpath) {
            const xpathParts = attachment.question_xpath.split('/');
            const fieldName = xpathParts[xpathParts.length - 1];
            const ext = attachment.filename.split('.').pop() || 'jpg';
            photoName = `${fieldName}.${ext}`;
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
      return c.json({ success: false, error: "Aucune photo trouvée dans les soumissions" }, 400);
    }

    // 3. Generate ZIP file
    console.log(`Generating ZIP with ${photosDownloaded} photos`);
    const zipBlob = await zip.generateAsync({ type: 'uint8array' });
    
    // Return ZIP as binary response
    return new Response(zipBlob, {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="kobo-photos-${new Date().toISOString().split('T')[0]}.zip"`,
      },
    });

  } catch (error) {
    console.log(`Generate ZIP error: ${error}`);
    return c.json({ 
      success: false, 
      error: `Erreur: ${error instanceof Error ? error.message : 'Erreur inconnue'}` 
    }, 500);
  }
});

// Google OAuth2 - Initiate authentication
app.get("/make-server-d8cc8b50/auth/google", async (c) => {
  try {
    const clientId = Deno.env.get('GOOGLE_CLIENT_ID');
    const projectId = Deno.env.get('SUPABASE_URL')?.split('//')[1]?.split('.')[0];
    
    if (!clientId) {
      console.log("Google Client ID not configured");
      return c.json({ error: "Google Client ID non configuré" }, 500);
    }

    const redirectUri = `https://${projectId}.supabase.co/functions/v1/make-server-d8cc8b50/auth/google/callback`;
    const scope = 'https://www.googleapis.com/auth/drive.file';
    
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
      `client_id=${encodeURIComponent(clientId)}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&response_type=code` +
      `&scope=${encodeURIComponent(scope)}` +
      `&access_type=offline` +
      `&prompt=consent`;

    return c.json({ authUrl });
  } catch (error) {
    console.log(`OAuth initialization error: ${error}`);
    return c.json({ error: `Erreur d'initialisation OAuth: ${error instanceof Error ? error.message : 'Erreur inconnue'}` }, 500);
  }
});

// Google OAuth2 - Handle callback
app.get("/make-server-d8cc8b50/auth/google/callback", async (c) => {
  try {
    const code = c.req.query('code');
    
    if (!code) {
      return c.html(`
        <html>
          <body>
            <h1>❌ Authentification échouée</h1>
            <p>Aucun code d'autorisation reçu.</p>
            <script>window.close();</script>
          </body>
        </html>
      `);
    }

    const clientId = Deno.env.get('GOOGLE_CLIENT_ID');
    const clientSecret = Deno.env.get('GOOGLE_CLIENT_SECRET');
    const projectId = Deno.env.get('SUPABASE_URL')?.split('//')[1]?.split('.')[0];
    const redirectUri = `https://${projectId}.supabase.co/functions/v1/make-server-d8cc8b50/auth/google/callback`;

    if (!clientId || !clientSecret) {
      console.log("Google credentials not configured");
      return c.html(`
        <html>
          <body>
            <h1>❌ Erreur de configuration</h1>
            <p>Les identifiants Google ne sont pas configurés.</p>
            <script>window.close();</script>
          </body>
        </html>
      `);
    }

    // Exchange code for access token
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        code: code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.log(`Token exchange failed: ${errorText}`);
      return c.html(`
        <html>
          <body>
            <h1>❌ Erreur d'authentification</h1>
            <p>Impossible d'échanger le code d'autorisation.</p>
            <script>window.close();</script>
          </body>
        </html>
      `);
    }

    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;

    console.log("Google authentication successful");

    return c.html(`
      <html>
        <body style="font-family: Arial, sans-serif; text-align: center; padding: 50px;">
          <h1 style="color: green;">✅ Connexion réussie !</h1>
          <p>Vous pouvez fermer cette fenêtre.</p>
          <script>
            if (window.opener) {
              window.opener.postMessage({ type: 'google-auth-success', token: '${accessToken}' }, '*');
            }
            setTimeout(() => window.close(), 2000);
          </script>
        </body>
      </html>
    `);
  } catch (error) {
    console.log(`OAuth callback error: ${error}`);
    return c.html(`
      <html>
        <body>
          <h1>❌ Erreur</h1>
          <p>Une erreur est survenue lors de l'authentification.</p>
          <script>window.close();</script>
        </body>
      </html>
    `);
  }
});

// Sync KoboCollect photos to Google Drive
app.post("/make-server-d8cc8b50/sync", async (c) => {
  try {
    const { koboToken, koboUrl, googleDriveToken, formUid } = await c.req.json();

    if (!koboToken || !koboUrl || !googleDriveToken || !formUid) {
      console.log("Missing required parameters for sync");
      return c.json({ error: "Paramètres manquants" }, 400);
    }

    console.log(`Starting sync for form: ${formUid}`);

    // 1. Fetch submissions from KoboCollect
    const submissionsUrl = `${koboUrl}/api/v2/assets/${formUid}/data/?format=json`;
    console.log(`Fetching submissions from: ${submissionsUrl}`);

    const submissionsResponse = await fetch(submissionsUrl, {
      headers: {
        Authorization: `Token ${koboToken}`,
      },
    });

    if (!submissionsResponse.ok) {
      const errorText = await submissionsResponse.text();
      console.log(`KoboCollect API error: ${submissionsResponse.status} - ${errorText}`);
      return c.json({ error: `Erreur API KoboCollect: ${submissionsResponse.status}` }, 500);
    }

    const submissionsData = await submissionsResponse.json();
    const submissions = submissionsData.results || [];
    
    console.log(`Found ${submissions.length} submissions`);

    let photosUploaded = 0;
    const foldersCreated = new Set<string>();

    // 2. Process each submission
    for (const submission of submissions) {
      // Find the NPI field (could be named differently)
      const npi = submission.NPI || submission.npi || submission.numero_npi || submission.numeroNPI;
      
      if (!npi) {
        console.log(`Submission ${submission._id} has no NPI field, skipping`);
        continue;
      }

      console.log(`Processing submission for NPI: ${npi}`);

      // 3. Find all photo attachments in the submission
      const attachments = submission._attachments || [];
      const photoAttachments = attachments.filter((att: any) => 
        att.mimetype && att.mimetype.startsWith('image/')
      );

      if (photoAttachments.length === 0) {
        console.log(`No photos found for NPI: ${npi}`);
        continue;
      }

      // 4. Create folder in Google Drive for this NPI (if not exists)
      let folderId = null;
      
      if (!foldersCreated.has(npi)) {
        // Search for existing folder
        const searchUrl = `https://www.googleapis.com/drive/v3/files?q=name='${npi}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;
        const searchResponse = await fetch(searchUrl, {
          headers: {
            Authorization: `Bearer ${googleDriveToken}`,
          },
        });

        if (searchResponse.ok) {
          const searchData = await searchResponse.json();
          if (searchData.files && searchData.files.length > 0) {
            folderId = searchData.files[0].id;
            console.log(`Found existing folder for NPI ${npi}: ${folderId}`);
          }
        }

        // Create folder if it doesn't exist
        if (!folderId) {
          const createFolderResponse = await fetch('https://www.googleapis.com/drive/v3/files', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${googleDriveToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              name: npi,
              mimeType: 'application/vnd.google-apps.folder',
            }),
          });

          if (createFolderResponse.ok) {
            const folderData = await createFolderResponse.json();
            folderId = folderData.id;
            foldersCreated.add(npi);
            console.log(`Created new folder for NPI ${npi}: ${folderId}`);
          } else {
            const errorText = await createFolderResponse.text();
            console.log(`Failed to create folder for NPI ${npi}: ${errorText}`);
            continue;
          }
        }
      }

      // 5. Download and upload each photo
      for (const attachment of photoAttachments) {
        try {
          const photoUrl = attachment.download_url || attachment.download_large_url || attachment.download_medium_url;
          
          if (!photoUrl) {
            console.log(`No download URL for attachment: ${attachment.filename}`);
            continue;
          }

          console.log(`Downloading photo: ${attachment.filename}`);

          // Download photo from KoboCollect
          const photoResponse = await fetch(photoUrl, {
            headers: {
              Authorization: `Token ${koboToken}`,
            },
          });

          if (!photoResponse.ok) {
            console.log(`Failed to download photo: ${attachment.filename}`);
            continue;
          }

          const photoBlob = await photoResponse.blob();
          const photoBuffer = await photoBlob.arrayBuffer();

          // Upload to Google Drive
          console.log(`Uploading photo ${attachment.filename} to folder ${folderId}`);

          const metadata = {
            name: attachment.filename,
            parents: [folderId],
          };

          const form = new FormData();
          form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
          form.append('file', new Blob([photoBuffer], { type: attachment.mimetype }));

          const uploadResponse = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${googleDriveToken}`,
            },
            body: form,
          });

          if (uploadResponse.ok) {
            photosUploaded++;
            console.log(`Successfully uploaded: ${attachment.filename}`);
          } else {
            const errorText = await uploadResponse.text();
            console.log(`Failed to upload ${attachment.filename}: ${errorText}`);
          }
        } catch (error) {
          console.log(`Error processing attachment ${attachment.filename}: ${error}`);
        }
      }
    }

    console.log(`Sync completed. Photos uploaded: ${photosUploaded}, Folders created: ${foldersCreated.size}`);

    return c.json({
      success: true,
      photosUploaded,
      foldersCreated: foldersCreated.size,
      submissionsProcessed: submissions.length,
    });
  } catch (error) {
    console.log(`Sync error: ${error}`);
    return c.json({ error: `Erreur de synchronisation: ${error instanceof Error ? error.message : 'Erreur inconnue'}` }, 500);
  }
});

Deno.serve(app.fetch);