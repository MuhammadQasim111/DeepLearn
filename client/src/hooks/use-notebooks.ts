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

export function useNotebooks() {
  return useQuery({
    queryKey: [api.notebooks.list.path],
    queryFn: async () => {
      const res = await fetch(api.notebooks.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch notebooks");
      return parseWithLogging(api.notebooks.list.responses[200], await res.json(), "notebooks.list");
    },
  });
}

export function useNotebook(id: number) {
  return useQuery({
    queryKey: [api.notebooks.get.path, id],
    queryFn: async () => {
      if (!id) return null;
      const url = buildUrl(api.notebooks.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch notebook");
      return parseWithLogging(api.notebooks.get.responses[200], await res.json(), "notebooks.get");
    },
    enabled: !!id,
  });
}

export function useCreateNotebook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: z.infer<typeof api.notebooks.create.input>) => {
      const validated = api.notebooks.create.input.parse(data);
      const res = await fetch(api.notebooks.create.path, {
        method: api.notebooks.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create notebook");
      return parseWithLogging(api.notebooks.create.responses[201], await res.json(), "notebooks.create");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.notebooks.list.path] });
    },
  });
}

export function useDeleteNotebook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.notebooks.delete.path, { id });
      const res = await fetch(url, {
        method: api.notebooks.delete.method,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete notebook");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.notebooks.list.path] });
    },
  });
}
