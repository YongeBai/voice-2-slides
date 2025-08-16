import { type Presentation, type PresentationRecord, type InsertPresentation, presentations } from "@shared/schema";
import { db } from "./db";
import { desc, eq } from "drizzle-orm";

export interface IStorage {
  createPresentation(data: InsertPresentation): Promise<PresentationRecord>;
  getPresentation(id: number): Promise<PresentationRecord | undefined>;
  getAllPresentations(): Promise<PresentationRecord[]>;
  deletePresentation(id: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async createPresentation(data: InsertPresentation): Promise<PresentationRecord> {
    const [presentation] = await db
      .insert(presentations)
      .values({
        ...data,
        updatedAt: new Date(),
      })
      .returning();
    return presentation;
  }

  async getPresentation(id: number): Promise<PresentationRecord | undefined> {
    const [presentation] = await db
      .select()
      .from(presentations)
      .where(eq(presentations.id, id));
    return presentation || undefined;
  }

  async getAllPresentations(): Promise<PresentationRecord[]> {
    return await db
      .select()
      .from(presentations)
      .orderBy(desc(presentations.createdAt));
  }

  async deletePresentation(id: number): Promise<void> {
    await db
      .delete(presentations)
      .where(eq(presentations.id, id));
  }
}

export const storage = new DatabaseStorage();
