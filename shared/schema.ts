import { z } from "zod";
import { createInsertSchema } from "drizzle-zod";

// Presentation data structure
export const slideSchema = z.object({
  title: z.string(),
  bullets: z.array(z.string()),
  speakerNotes: z.string(),
});

export const presentationSchema = z.object({
  slides: z.array(slideSchema),
});

export type Slide = z.infer<typeof slideSchema>;
export type Presentation = z.infer<typeof presentationSchema>;

// API request/response types
export const generatePresentationRequestSchema = z.object({
  audioData: z.string(), // base64 encoded audio
  mimeType: z.string(),
});

export type GeneratePresentationRequest = z.infer<typeof generatePresentationRequestSchema>;
