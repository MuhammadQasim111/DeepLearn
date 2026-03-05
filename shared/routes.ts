import { z } from "zod";
import { insertNotebookSchema, insertDocumentSchema, insertNoteSchema, notebooks, documents, notes, users, insertUserSchema } from "./schema";

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  auth: {
    login: {
      method: "POST" as const,
      path: "/api/login" as const,
      input: insertUserSchema,
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: z.object({ message: z.string() }),
      }
    },
    register: {
      method: "POST" as const,
      path: "/api/register" as const,
      input: insertUserSchema,
      responses: {
        201: z.custom<typeof users.$inferSelect>(),
        400: errorSchemas.validation,
      }
    },
    logout: {
      method: "POST" as const,
      path: "/api/logout" as const,
      responses: {
        200: z.void()
      }
    },
    me: {
      method: "GET" as const,
      path: "/api/user" as const,
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: z.object({ message: z.string() }),
      }
    }
  },
  notebooks: {
    list: {
      method: "GET" as const,
      path: "/api/notebooks" as const,
      responses: {
        200: z.array(z.custom<typeof notebooks.$inferSelect>()),
      }
    },
    get: {
      method: "GET" as const,
      path: "/api/notebooks/:id" as const,
      responses: {
        200: z.custom<typeof notebooks.$inferSelect>(),
        404: errorSchemas.notFound,
      }
    },
    create: {
      method: "POST" as const,
      path: "/api/notebooks" as const,
      input: insertNotebookSchema,
      responses: {
        201: z.custom<typeof notebooks.$inferSelect>(),
        400: errorSchemas.validation,
      }
    },
    update: {
      method: "PUT" as const,
      path: "/api/notebooks/:id" as const,
      input: insertNotebookSchema.partial(),
      responses: {
        200: z.custom<typeof notebooks.$inferSelect>(),
        404: errorSchemas.notFound,
      }
    },
    delete: {
      method: "DELETE" as const,
      path: "/api/notebooks/:id" as const,
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      }
    }
  },
  documents: {
    list: {
      method: "GET" as const,
      path: "/api/notebooks/:notebookId/documents" as const,
      responses: {
        200: z.array(z.custom<typeof documents.$inferSelect>()),
      }
    },
    create: {
      method: "POST" as const,
      path: "/api/notebooks/:notebookId/documents" as const,
      input: z.object({ name: z.string(), type: z.string(), content: z.string() }),
      responses: {
        201: z.custom<typeof documents.$inferSelect>(),
        400: errorSchemas.validation,
      }
    },
    delete: {
      method: "DELETE" as const,
      path: "/api/documents/:id" as const,
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      }
    }
  },
  notes: {
    list: {
      method: "GET" as const,
      path: "/api/notebooks/:notebookId/notes" as const,
      responses: {
        200: z.array(z.custom<typeof notes.$inferSelect>()),
      }
    },
    create: {
      method: "POST" as const,
      path: "/api/notebooks/:notebookId/notes" as const,
      input: z.object({ content: z.string() }),
      responses: {
        201: z.custom<typeof notes.$inferSelect>(),
        400: errorSchemas.validation,
      }
    },
    delete: {
      method: "DELETE" as const,
      path: "/api/notes/:id" as const,
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      }
    }
  },
  rag: {
    ask: {
      method: "POST" as const,
      path: "/api/notebooks/:notebookId/ask" as const,
      input: z.object({ question: z.string() }),
      responses: {
        200: z.object({
          answer: z.string(),
          sources: z.array(z.object({
            documentName: z.string(),
            content: z.string(),
          })),
        }),
      }
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

export type NotebookResponse = z.infer<typeof api.notebooks.list.responses[200]>;
export type DocumentResponse = z.infer<typeof api.documents.list.responses[200]>;
export type NoteResponse = z.infer<typeof api.notes.list.responses[200]>;
