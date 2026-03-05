import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth } from "./auth";
import { api } from "@shared/routes";
import { z } from "zod";
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY,
  httpOptions: {
    apiVersion: "",
    baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL,
  },
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  setupAuth(app);

  // Middleware to ensure user is authenticated
  const requireAuth = (req: any, res: any, next: any) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    next();
  };

  // Notebooks
  app.get(api.notebooks.list.path, requireAuth, async (req, res) => {
    const notebooks = await storage.getNotebooks(req.user!.id);
    res.json(notebooks);
  });

  app.get(api.notebooks.get.path, requireAuth, async (req, res) => {
    const notebook = await storage.getNotebook(Number(req.params.id));
    if (!notebook) {
      return res.status(404).json({ message: "Notebook not found" });
    }
    if (notebook.userId !== req.user!.id) {
      return res.status(403).json({ message: "Forbidden" });
    }
    res.json(notebook);
  });

  app.post(api.notebooks.create.path, requireAuth, async (req, res) => {
    try {
      const input = api.notebooks.create.input.parse(req.body);
      const notebook = await storage.createNotebook({ ...input, userId: req.user!.id });
      res.status(201).json(notebook);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.delete(api.notebooks.delete.path, requireAuth, async (req, res) => {
    const notebook = await storage.getNotebook(Number(req.params.id));
    if (!notebook) return res.status(404).json({ message: "Not found" });
    if (notebook.userId !== req.user!.id) return res.status(403).json({ message: "Forbidden" });
    
    await storage.deleteNotebook(Number(req.params.id));
    res.status(204).send();
  });

  // Documents
  app.get(api.documents.list.path, requireAuth, async (req, res) => {
    const notebook = await storage.getNotebook(Number(req.params.notebookId));
    if (!notebook) return res.status(404).json({ message: "Notebook not found" });
    if (notebook.userId !== req.user!.id) return res.status(403).json({ message: "Forbidden" });

    const documents = await storage.getDocuments(notebook.id);
    res.json(documents);
  });

  app.post(api.documents.create.path, requireAuth, async (req, res) => {
    const notebook = await storage.getNotebook(Number(req.params.notebookId));
    if (!notebook) return res.status(404).json({ message: "Notebook not found" });
    if (notebook.userId !== req.user!.id) return res.status(403).json({ message: "Forbidden" });

    try {
      const input = api.documents.create.input.parse(req.body);
      const doc = await storage.createDocument({
        notebookId: notebook.id,
        name: input.name,
        type: input.type,
        content: input.content
      });

      // Simple chunking strategy: split by paragraphs or max ~1000 characters
      const chunks = input.content.split(/\n\s*\n/);
      for (let i = 0; i < chunks.length; i++) {
        if (chunks[i].trim()) {
          await storage.createChunk({
            documentId: doc.id,
            content: chunks[i].trim(),
            sequence: i,
          });
        }
      }

      res.status(201).json(doc);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.delete(api.documents.delete.path, requireAuth, async (req, res) => {
    await storage.deleteDocument(Number(req.params.id));
    res.status(204).send();
  });

  // Notes
  app.get(api.notes.list.path, requireAuth, async (req, res) => {
    const notes = await storage.getNotes(Number(req.params.notebookId));
    res.json(notes);
  });

  app.post(api.notes.create.path, requireAuth, async (req, res) => {
    try {
      const input = api.notes.create.input.parse(req.body);
      const note = await storage.createNote({
        notebookId: Number(req.params.notebookId),
        content: input.content,
      });
      res.status(201).json(note);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.delete(api.notes.delete.path, requireAuth, async (req, res) => {
    await storage.deleteNote(Number(req.params.id));
    res.status(204).send();
  });

  // RAG / AI
  app.post(api.rag.ask.path, requireAuth, async (req, res) => {
    const notebook = await storage.getNotebook(Number(req.params.notebookId));
    if (!notebook) return res.status(404).json({ message: "Notebook not found" });
    if (notebook.userId !== req.user!.id) return res.status(403).json({ message: "Forbidden" });

    try {
      const { question } = api.rag.ask.input.parse(req.body);
      
      // Get all documents and chunks for this notebook
      const docs = await storage.getDocuments(notebook.id);
      const allChunks = await storage.getNotebookChunks(notebook.id);
      
      if (allChunks.length === 0) {
        return res.json({
          answer: "I couldn't find any sources in this notebook to answer your question. Please add some documents first.",
          sources: []
        });
      }

      // Simple retrieve: include all chunks for context (assumes small context for MVP)
      const contextText = allChunks.map(c => `[Source: Document ${docs.find(d => d.id === c.documentId)?.name}]\n${c.content}`).join("\n\n");

      const prompt = `
You are an AI-powered learning assistant. Your goal is to help users learn deeply, NOT to just give them the answer or do their work for them.
ALWAYS ground your answer in the provided context sources. 
DO NOT hallucinate. If the answer is not in the sources, say you don't know based on the provided material.
For every claim or piece of information, append a citation like [Source: Document Name].

Context:
${contextText}

Question:
${question}

Answer the question factually based ONLY on the context above.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
      });

      const answerText = response.text || "I'm sorry, I couldn't generate an answer.";
      
      res.json({
        answer: answerText,
        sources: docs.map(d => ({
          documentName: d.name,
          content: d.content.substring(0, 200) + "..." // preview
        }))
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  return httpServer;
}
