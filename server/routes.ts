import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { generatePresentation } from "./services/gemini";
import { presentationSchema } from "@shared/schema";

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

      res.json(validatedPresentation);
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

  const httpServer = createServer(app);
  return httpServer;
}
