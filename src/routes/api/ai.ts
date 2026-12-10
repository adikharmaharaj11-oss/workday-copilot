import { createFileRoute } from "@tanstack/react-router";

// Streams real AI output for the planner, research and chat screens.
// Called only by this app's own interface (src/lib/ai-client.ts).
export const Route = createFileRoute("/api/ai")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleAiRequest } = await import("@/lib/ai.server");
        return handleAiRequest(request);
      },
    },
  },
});
