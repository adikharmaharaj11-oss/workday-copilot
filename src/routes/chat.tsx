import { createFileRoute } from "@tanstack/react-router";
import { Check, Copy, Pencil, Plus, Send, Sparkles, Square, X } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { copyText } from "@/components/ai-output";
import { Markdown } from "@/components/markdown";
import { ResponsibleAiNote } from "@/components/responsible-ai";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAiStream } from "@/lib/ai-client";
import { todayLong } from "@/lib/dates";
import { pageHead } from "@/lib/seo";
import { actions, useAppState, type ChatMessage } from "@/lib/store";

export const Route = createFileRoute("/chat")({
  head: () =>
    pageHead(
      "AI Chat",
      "Ask workplace questions and get help with HR tasks, emails, reports, brainstorming and productivity.",
    ),
  component: Chat,
});

const SUGGESTIONS = [
  "Draft a polite email asking a colleague for an overdue report",
  "Help me structure a monthly progress report for my manager",
  "How should I prepare for a difficult performance conversation?",
  "Brainstorm ways to make our weekly team meeting shorter",
];

function AssistantMessage({ message }: { message: ChatMessage }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(message.content);

  return (
    <div className="min-w-0 max-w-full rounded-2xl rounded-tl-sm border bg-card p-4 shadow-card sm:max-w-[85%]">
      {editing ? (
        <Textarea
          aria-label="Edit AI reply"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="min-h-48 font-mono text-sm"
        />
      ) : (
        <Markdown>{message.content}</Markdown>
      )}
      <div className="mt-3 flex items-center gap-1 border-t pt-2">
        {editing ? (
          <>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setEditing(false);
                setValue(message.content);
              }}
            >
              <X /> Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => {
                actions.updateChatMessage(message.id, value);
                setEditing(false);
              }}
            >
              <Check /> Save
            </Button>
          </>
        ) : (
          <>
            <Button size="sm" variant="ghost" onClick={() => copyText(message.content)}>
              <Copy /> Copy
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setValue(message.content);
                setEditing(true);
              }}
            >
              <Pencil /> Edit
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

function Chat() {
  const state = useAppState();
  const [text, setText] = useState("");
  const { streaming, draft, run, stop } = useAiStream();
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [state.chat.length, draft]);

  const send = async (raw: string) => {
    const content = raw.trim();
    if (!content || streaming) return;
    setText("");
    const history = [...state.chat, { role: "user" as const, content }];
    actions.addChatMessage("user", content);
    const result = await run({
      feature: "chat",
      today: todayLong(),
      profile: state.settings,
      openTasks: state.tasks
        .filter((t) => !t.completed)
        .slice(0, 15)
        .map((t) => `${t.title}${t.deadline ? ` (due ${t.deadline})` : ""}`.slice(0, 260)),
      messages: history
        .slice(-30)
        .map((m) => ({ role: m.role, content: m.content.slice(0, 12_000) })),
    });
    if (result?.text.trim()) actions.addChatMessage("assistant", result.text);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void send(text);
    }
  };

  const empty = state.chat.length === 0 && !streaming;

  return (
    <div className="mx-auto flex h-[calc(100dvh-3.5rem)] w-full max-w-4xl flex-col px-4 sm:px-6">
      <div className="flex items-center justify-between gap-3 py-4">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold sm:text-2xl">AI Chat</h1>
          <p className="truncate text-sm text-muted-foreground">
            Your workplace assistant for writing, HR and productivity.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0"
          disabled={state.chat.length === 0 || streaming}
          onClick={() => actions.clearChat()}
        >
          <Plus /> New chat
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pb-4" aria-live="polite">
        {empty ? (
          <div className="grid h-full place-items-center">
            <div className="w-full max-w-xl text-center">
              <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-gradient-primary shadow-glow">
                <Sparkles className="size-6 text-primary-foreground" />
              </span>
              <h2 className="mt-4 text-lg font-semibold">How can I help with work today?</h2>
              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => void send(s)}
                    className="rounded-xl border bg-card p-3 text-left text-sm text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {state.chat.map((m) =>
              m.role === "user" ? (
                <div key={m.id} className="flex justify-end">
                  <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-tr-sm bg-primary px-4 py-2.5 text-sm text-primary-foreground [overflow-wrap:anywhere]">
                    {m.content}
                  </p>
                </div>
              ) : (
                <div key={m.id} className="flex justify-start">
                  <AssistantMessage message={m} />
                </div>
              ),
            )}
            {streaming && (
              <div className="flex justify-start">
                <div className="min-w-0 max-w-full rounded-2xl rounded-tl-sm border bg-card p-4 shadow-card sm:max-w-[85%]">
                  {draft ? (
                    <Markdown>{draft}</Markdown>
                  ) : (
                    <p className="text-sm text-muted-foreground">Thinking…</p>
                  )}
                  <span className="mt-2 inline-block h-4 w-2 animate-pulse rounded-sm bg-primary align-middle" />
                </div>
              </div>
            )}
            <div ref={bottom} />
          </div>
        )}
      </div>

      <div className="space-y-2 pb-4">
        <form
          className="flex items-end gap-2 rounded-2xl border bg-card p-2 shadow-card focus-within:border-primary/60"
          onSubmit={(e) => {
            e.preventDefault();
            void send(text);
          }}
        >
          <Textarea
            aria-label="Message"
            value={text}
            rows={1}
            maxLength={12_000}
            placeholder="Ask anything about work…"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
            className="max-h-40 min-h-10 flex-1 resize-none border-0 bg-transparent shadow-none focus-visible:ring-0 dark:bg-transparent"
          />
          {streaming ? (
            <Button type="button" size="icon" variant="secondary" onClick={stop} aria-label="Stop">
              <Square />
            </Button>
          ) : (
            <Button type="submit" size="icon" disabled={!text.trim()} aria-label="Send message">
              <Send />
            </Button>
          )}
        </form>
        <ResponsibleAiNote />
      </div>
    </div>
  );
}
