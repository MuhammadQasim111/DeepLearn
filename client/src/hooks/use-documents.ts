import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { z } from "zod";

function parseWithLogging<T>(schema: z.ZodSchema<T>, data: unknown, label: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    console.error(`[Zod] ${label} validation failed:`, result.error.format());
    throw result.error;
  }
  return result.data;
}

export function useDocuments(notebookId: number) {
  const url = buildUrl(api.documents.list.path, { notebookId });
  return useQuery({
    queryKey: [url],
    queryFn: async () => {
      if (!notebookId) return [];
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch documents");
      return parseWithLogging(api.documents.list.responses[200], await res.json(), "documents.list");
    },
    enabled: !!notebookId,
  });
}

export function useCreateDocument(notebookId: number) {
  const queryClient = useQueryClient();
  const url = buildUrl(api.documents.create.path, { notebookId });
  
  return useMutation({
    mutationFn: async (data: z.infer<typeof api.documents.create.input>) => {
      const validated = api.documents.create.input.parse(data);
      const res = await fetch(url, {
        method: api.documents.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create document");
      return parseWithLogging(api.documents.create.responses[201], await res.json(), "documents.create");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [url] });
    },
  });
}

export function useDeleteDocument(notebookId: number) {
  const queryClient = useQueryClient();
  const listUrl = buildUrl(api.documents.list.path, { notebookId });
  
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.documents.delete.path, { id });
      const res = await fetch(url, {
        method: api.documents.delete.method,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete document");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [listUrl] });
    },
  });
}
