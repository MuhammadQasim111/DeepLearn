import { db } from "./db";
import { users, notebooks, documents, chunks, notes, type User, type InsertUser, type Notebook, type InsertNotebook, type Document, type InsertDocument, type Chunk, type InsertChunk, type Note, type InsertNote } from "@shared/schema";
import { eq } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Notebooks
  getNotebooks(userId: string): Promise<Notebook[]>;
  getNotebook(id: number): Promise<Notebook | undefined>;
  createNotebook(notebook: InsertNotebook & { userId: string }): Promise<Notebook>;
  updateNotebook(id: number, updates: Partial<InsertNotebook>): Promise<Notebook>;
  deleteNotebook(id: number): Promise<void>;

  // Documents
  getDocuments(notebookId: number): Promise<Document[]>;
  getDocument(id: number): Promise<Document | undefined>;
  createDocument(doc: InsertDocument): Promise<Document>;
  deleteDocument(id: number): Promise<void>;

  // Chunks
  getChunks(documentId: number): Promise<Chunk[]>;
  createChunk(chunk: InsertChunk): Promise<Chunk>;
  getNotebookChunks(notebookId: number): Promise<Chunk[]>;

  // Notes
  getNotes(notebookId: number): Promise<Note[]>;
  createNote(note: InsertNote): Promise<Note>;
  deleteNote(id: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  // Notebooks
  async getNotebooks(userId: string): Promise<Notebook[]> {
    return await db.select().from(notebooks).where(eq(notebooks.userId, userId));
  }

  async getNotebook(id: number): Promise<Notebook | undefined> {
    const [notebook] = await db.select().from(notebooks).where(eq(notebooks.id, id));
    return notebook;
  }

  async createNotebook(notebook: InsertNotebook & { userId: string }): Promise<Notebook> {
    const [newNotebook] = await db.insert(notebooks).values(notebook).returning();
    return newNotebook;
  }

  async updateNotebook(id: number, updates: Partial<InsertNotebook>): Promise<Notebook> {
    const [updated] = await db.update(notebooks).set(updates).where(eq(notebooks.id, id)).returning();
    return updated;
  }

  async deleteNotebook(id: number): Promise<void> {
    await db.delete(notebooks).where(eq(notebooks.id, id));
  }

  // Documents
  async getDocuments(notebookId: number): Promise<Document[]> {
    return await db.select().from(documents).where(eq(documents.notebookId, notebookId));
  }

  async getDocument(id: number): Promise<Document | undefined> {
    const [doc] = await db.select().from(documents).where(eq(documents.id, id));
    return doc;
  }

  async createDocument(doc: InsertDocument): Promise<Document> {
    const [newDoc] = await db.insert(documents).values(doc).returning();
    return newDoc;
  }

  async deleteDocument(id: number): Promise<void> {
    await db.delete(documents).where(eq(documents.id, id));
  }

  // Chunks
  async getChunks(documentId: number): Promise<Chunk[]> {
    return await db.select().from(chunks).where(eq(chunks.documentId, documentId)).orderBy(chunks.sequence);
  }

  async createChunk(chunk: InsertChunk): Promise<Chunk> {
    const [newChunk] = await db.insert(chunks).values(chunk).returning();
    return newChunk;
  }

  async getNotebookChunks(notebookId: number): Promise<Chunk[]> {
    const notebookDocs = await this.getDocuments(notebookId);
    if (notebookDocs.length === 0) return [];
    
    const docIds = notebookDocs.map(d => d.id);
    const allChunks = [];
    
    // In a real app we'd use `inArray`, but for simplicity here we just loop
    for (const id of docIds) {
      const docChunks = await this.getChunks(id);
      allChunks.push(...docChunks);
    }
    
    return allChunks;
  }

  // Notes
  async getNotes(notebookId: number): Promise<Note[]> {
    return await db.select().from(notes).where(eq(notes.notebookId, notebookId));
  }

  async createNote(note: InsertNote): Promise<Note> {
    const [newNote] = await db.insert(notes).values(note).returning();
    return newNote;
  }

  async deleteNote(id: number): Promise<void> {
    await db.delete(notes).where(eq(notes.id, id));
  }
}

export const storage = new DatabaseStorage();
