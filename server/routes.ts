import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { generatePresentation } from "./services/gemini";
import { presentationSchema, insertPresentationSchema } from "@shared/schema";
import { storage } from "./storage";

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

  const httpServer = createServer(app);
  return httpServer;
}
