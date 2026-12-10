import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";

import type { Level, PlanMode, ResearchInputType, Settings } from "./store";

type Profile = Pick<Settings, "name" | "role" | "tone">;

export type AiRequest =
  | {
      feature: "planner";
      mode: PlanMode;
      today: string;
      workStart: string;
      workEnd: string;
      profile: Profile;
      tasks: {
        title: string;
        notes: string;
        deadline: string;
        urgency: Level;
        importance: Level;
        estimateMinutes: number;
      }[];
    }
  | { feature: "research"; inputType: ResearchInputType; input: string; focus: string; profile: Profile }
  | {
      feature: "chat";
      today: string;
      profile: Profile;
      openTasks: string[];
      messages: { role: "user" | "assistant"; content: string }[];
    };

export interface AiResult {
  text: string;
  /** True when the person pressed Stop before the answer finished. */
  stopped: boolean;
}

const GENERIC = "The AI couldn't finish this answer. Please try again.";

async function streamAi(
  body: AiRequest,
  onText: (text: string) => void,
  signal: AbortSignal,
): Promise<AiResult> {
  let text = "";
  try {
    const res = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
    if (!res.ok || !res.body) {
      const data: unknown = await res.json().catch(() => null);
      const message =
        data && typeof data === "object" && "error" in data && typeof data.error === "string"
          ? data.error
          : GENERIC;
      throw new Error(message);
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === "[DONE]") continue;
        let event: { type?: unknown; delta?: unknown };
        try {
          event = JSON.parse(payload) as { type?: unknown; delta?: unknown };
        } catch {
          continue;
        }
        if (event.type === "response.output_text.delta" && typeof event.delta === "string") {
          text += event.delta;
          onText(text);
        } else if (event.type === "error" || event.type === "response.failed") {
          throw new Error(GENERIC);
        }
      }
    }
  } catch (error) {
    if (signal.aborted) return { text, stopped: true };
    throw error;
  }
  if (!text.trim()) throw new Error("The AI returned an empty answer. Please try again.");
  return { text, stopped: false };
}

/** Runs one AI request at a time, exposing the partial text while it streams. */
export function useAiStream() {
  const [streaming, setStreaming] = useState(false);
  const [draft, setDraft] = useState("");
  const controller = useRef<AbortController | null>(null);

  const run = useCallback(async (body: AiRequest): Promise<AiResult | null> => {
    const ctrl = new AbortController();
    controller.current = ctrl;
    setDraft("");
    setStreaming(true);
    try {
      return await streamAi(body, setDraft, ctrl.signal);
    } catch (error) {
      toast.error(error instanceof Error && error.message ? error.message : GENERIC);
      return null;
    } finally {
      setStreaming(false);
      setDraft("");
    }
  }, []);

  const stop = useCallback(() => controller.current?.abort(), []);

  return { streaming, draft, run, stop };
}
