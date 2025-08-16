import { type Presentation } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // No persistent storage needed for this application
  // All processing is stateless
}

export class MemStorage implements IStorage {
  constructor() {
    // No storage needed for this application
  }
}

export const storage = new MemStorage();
