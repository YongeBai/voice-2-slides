import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { generatePresentation } from "./services/gemini";
import { presentationSchema, insertPresentationSchema } from "@shared/schema";
import { storage } from "./storage";
import { getAuthUrl, exchangeCodeForTokens, createGoogleSlidesPresentation } from "./services/googleSlides";

interface MulterRequest extends Request {
  file?: Express.Multer.File;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req: any, file: any, cb: any) => {
    const allowedMimeTypes = ['audio/mp3', 'audio/mpeg', 'audio/wav', 'audio/m4a', 'audio/mp4'];
    if (allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only MP3, WAV, and M4A files are allowed.'));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  app.post('/api/generate', upload.single('audio'), async (req: MulterRequest, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: 'No audio file provided' });
      }

      const audioData = req.file.buffer.toString('base64');
      const mimeType = req.file.mimetype;

      console.log(`Processing audio file: ${req.file.originalname}, size: ${req.file.size} bytes`);

      // Generate presentation using Gemini AI
      const presentation = await generatePresentation(audioData, mimeType);

      // Validate the response structure
      const validatedPresentation = presentationSchema.parse(presentation);

      // Save to database
      const title = validatedPresentation.slides[0]?.title || 'Untitled Presentation';
      const savedPresentation = await storage.createPresentation({
        title: title,
        slides: validatedPresentation.slides,
      });

      res.json({
        ...validatedPresentation,
        id: savedPresentation.id,
        title: savedPresentation.title,
        createdAt: savedPresentation.createdAt,
      });
    } catch (error) {
      console.error('Error generating presentation:', error);
      
      if (error instanceof Error) {
        res.status(500).json({ 
          message: 'Failed to generate presentation', 
          error: error.message 
        });
      } else {
        res.status(500).json({ 
          message: 'An unexpected error occurred' 
        });
      }
    }
  });

  // Get all saved presentations
  app.get('/api/presentations', async (req, res) => {
    try {
      const presentations = await storage.getAllPresentations();
      res.json(presentations);
    } catch (error) {
      console.error('Error fetching presentations:', error);
      res.status(500).json({ message: 'Failed to fetch presentations' });
    }
  });

  // Get a specific presentation
  app.get('/api/presentations/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: 'Invalid presentation ID' });
      }

      const presentation = await storage.getPresentation(id);
      if (!presentation) {
        return res.status(404).json({ message: 'Presentation not found' });
      }

      res.json(presentation);
    } catch (error) {
      console.error('Error fetching presentation:', error);
      res.status(500).json({ message: 'Failed to fetch presentation' });
    }
  });

  // Delete a presentation
  app.delete('/api/presentations/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: 'Invalid presentation ID' });
      }

      await storage.deletePresentation(id);
      res.json({ message: 'Presentation deleted successfully' });
    } catch (error) {
      console.error('Error deleting presentation:', error);
      res.status(500).json({ message: 'Failed to delete presentation' });
    }
  });

  // Debug endpoint to check OAuth configuration
  app.get('/debug/oauth-config', (req, res) => {
    const protocol = req.get('x-forwarded-proto') || req.protocol;
    const host = req.get('host');
    const currentUrl = `${protocol}://${host}`;
    
    // Get the correct Replit domain redirect URI
    const replitDomain = process.env.REPLIT_DEV_DOMAIN;
    const correctRedirectUri = replitDomain ? 
      `https://${replitDomain}/auth/google/callback` : 
      `${currentUrl}/auth/google/callback`;
    
    res.json({
      message: "OAuth Configuration Debug Info",
      currentDomain: currentUrl,
      requestRedirectUri: `${currentUrl}/auth/google/callback`,
      correctRedirectUri: correctRedirectUri,
      configureInGoogleConsole: correctRedirectUri,
      environmentVars: {
        REPLIT_DEV_DOMAIN: process.env.REPLIT_DEV_DOMAIN,
        REPL_SLUG: process.env.REPL_SLUG,
        REPL_OWNER: process.env.REPL_OWNER,
        REPL_ID: process.env.REPL_ID
      },
      headers: {
        host: req.get('host'),
        'x-forwarded-proto': req.get('x-forwarded-proto'),
        'x-replit-user-id': req.get('x-replit-user-id')
      },
      instructions: {
        step1: "Copy the 'correctRedirectUri' value above",
        step2: "Go to Google Cloud Console > APIs & Services > Credentials",
        step3: "Edit your OAuth 2.0 Client ID",
        step4: "Add the correctRedirectUri to 'Authorized redirect URIs'",
        step5: "Save and try the export again"
      }
    });
  });

  // Google OAuth routes
  app.get('/auth/google', (req, res) => {
    try {
      console.log('=== Starting Google OAuth flow ===');
      console.log('Request host:', req.get('host'));
      console.log('Request protocol:', req.protocol);
      console.log('X-Forwarded-Proto:', req.get('x-forwarded-proto'));
      console.log('REPLIT_DEV_DOMAIN:', process.env.REPLIT_DEV_DOMAIN);
      console.log('GOOGLE_CLIENT_ID:', process.env.GOOGLE_CLIENT_ID ? `Set (${process.env.GOOGLE_CLIENT_ID.substring(0, 20)}...)` : 'Missing');
      console.log('GOOGLE_CLIENT_SECRET:', process.env.GOOGLE_CLIENT_SECRET ? 'Set' : 'Missing');
      
      // Get the current base URL dynamically
      const protocol = req.get('x-forwarded-proto') || req.protocol;
      const host = req.get('host');
      const baseUrl = `${protocol}://${host}`;
      
      console.log('Base URL:', baseUrl);
      
      const authUrl = getAuthUrl(baseUrl);
      console.log('Generated auth URL:', authUrl);
      console.log('=== Redirecting to Google ===');
      res.redirect(authUrl);
    } catch (error) {
      console.error('Error in /auth/google:', error);
      res.status(500).send(`OAuth initialization error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  });

  app.get('/auth/google/callback', async (req, res) => {
    try {
      console.log('=== OAuth callback received ===');
      console.log('Full URL:', req.url);
      console.log('Query params:', JSON.stringify(req.query, null, 2));
      console.log('Headers:', JSON.stringify({
        host: req.get('host'),
        'x-forwarded-proto': req.get('x-forwarded-proto'),
        'user-agent': req.get('user-agent'),
        referer: req.get('referer')
      }, null, 2));
      
      const { code, error, error_description } = req.query;
      
      if (error) {
        console.log('OAuth error received:', error, error_description);
        return res.status(400).send(`OAuth error: ${error} - ${error_description}`);
      }
      
      if (!code || typeof code !== 'string') {
        console.log('Missing authorization code');
        console.log('Available query params:', Object.keys(req.query));
        return res.status(400).send('Missing authorization code');
      }

      const protocol = req.get('x-forwarded-proto') || req.protocol;
      const host = req.get('host');
      const baseUrl = `${protocol}://${host}`;
      
      console.log('Exchanging code for tokens...');
      const tokens = await exchangeCodeForTokens(code, baseUrl);
      console.log('Successfully got tokens');
      
      // Store tokens in session or return them to client
      // For now, we'll redirect back with tokens in URL (not ideal for production)
      const accessToken = tokens.access_token;
      res.redirect(`/?access_token=${accessToken}`);
    } catch (error) {
      console.error('Error in Google OAuth callback:', error);
      res.status(500).send(`Authentication failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  });

  // Create Google Slides presentation
  app.post('/api/create-google-slides', async (req, res) => {
    try {
      const { accessToken, presentationId } = req.body;
      
      if (!accessToken) {
        return res.status(400).json({ message: 'Access token required' });
      }

      if (!presentationId) {
        return res.status(400).json({ message: 'Presentation ID required' });
      }

      // Get presentation from database
      const presentation = await storage.getPresentation(presentationId);
      if (!presentation) {
        return res.status(404).json({ message: 'Presentation not found' });
      }

      const slides = Array.isArray(presentation.slides) ? presentation.slides : [];
      
      // Create Google Slides presentation
      const googleSlidesUrl = await createGoogleSlidesPresentation(
        accessToken,
        presentation.title,
        slides
      );

      res.json({ url: googleSlidesUrl });
    } catch (error) {
      console.error('Error creating Google Slides presentation:', error);
      res.status(500).json({ message: 'Failed to create Google Slides presentation' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
