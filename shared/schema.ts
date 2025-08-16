import { z } from "zod";
import { createInsertSchema } from "drizzle-zod";
import { pgTable, serial, text, timestamp, jsonb } from "drizzle-orm/pg-core";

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

// Database schema
export const presentations = pgTable('presentations', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  slides: jsonb('slides').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const insertPresentationSchema = createInsertSchema(presentations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type PresentationRecord = typeof presentations.$inferSelect;
export type InsertPresentation = z.infer<typeof insertPresentationSchema>;
