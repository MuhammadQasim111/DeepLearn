import { useMutation } from "@tanstack/react-query";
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

export function useAskQuestion(notebookId: number) {
  const url = buildUrl(api.rag.ask.path, { notebookId });
  
  return useMutation({
    mutationFn: async (data: z.infer<typeof api.rag.ask.input>) => {
      const validated = api.rag.ask.input.parse(data);
      const res = await fetch(url, {
        method: api.rag.ask.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      
      if (!res.ok) {
        throw new Error("Failed to get answer");
      }
      
      return parseWithLogging(api.rag.ask.responses[200], await res.json(), "rag.ask");
    },
  });
}
