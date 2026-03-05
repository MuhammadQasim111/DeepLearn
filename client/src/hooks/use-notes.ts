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

export function useNotes(notebookId: number) {
  const url = buildUrl(api.notes.list.path, { notebookId });
  return useQuery({
    queryKey: [url],
    queryFn: async () => {
      if (!notebookId) return [];
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch notes");
      return parseWithLogging(api.notes.list.responses[200], await res.json(), "notes.list");
    },
    enabled: !!notebookId,
  });
}

export function useCreateNote(notebookId: number) {
  const queryClient = useQueryClient();
  const url = buildUrl(api.notes.create.path, { notebookId });
  
  return useMutation({
    mutationFn: async (data: z.infer<typeof api.notes.create.input>) => {
      const validated = api.notes.create.input.parse(data);
      const res = await fetch(url, {
        method: api.notes.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create note");
      return parseWithLogging(api.notes.create.responses[201], await res.json(), "notes.create");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [url] });
    },
  });
}

export function useDeleteNote(notebookId: number) {
  const queryClient = useQueryClient();
  const listUrl = buildUrl(api.notes.list.path, { notebookId });
  
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.notes.delete.path, { id });
      const res = await fetch(url, {
        method: api.notes.delete.method,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete note");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [listUrl] });
    },
  });
}
