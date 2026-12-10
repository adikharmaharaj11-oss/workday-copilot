import { createFileRoute } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";
import { FileText, Globe, Lightbulb, Sparkles, Square, Trash2, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AiOutput } from "@/components/ai-output";
import { PageHeader } from "@/components/page-header";
import { ResponsibleAiNote } from "@/components/responsible-ai";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useAiStream } from "@/lib/ai-client";
import { pageHead } from "@/lib/seo";
import { actions, useAppState, type ResearchInputType } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/research")({
  head: () =>
    pageHead(
      "Research Assistant",
      "Turn a topic, pasted text or a web page into a summary, key insights, recommendations and actionable findings.",
    ),
  component: Research,
});

const TYPES: Record<
  ResearchInputType,
  { label: string; icon: LucideIcon; placeholder: string; hint: string }
> = {
  topic: {
    label: "Topic",
    icon: Lightbulb,
    placeholder: "e.g. Four-day work week: impact on productivity and retention",
    hint: "Uses the AI's general knowledge, not a live web search, so recent facts may be missing.",
  },
  text: {
    label: "Pasted text",
    icon: FileText,
    placeholder: "Paste an article, report, meeting notes or policy text…",
    hint: "The analysis is based only on the text you paste (up to 30,000 characters).",
  },
  url: {
    label: "Website URL",
    icon: Globe,
    placeholder: "https://example.com/article",
    hint: "The page text is fetched and analysed. Pages behind a login or that block automated access can't be read.",
  },
};

function Research() {
  const state = useAppState();
  const [type, setType] = useState<ResearchInputType>("topic");
  const [inputs, setInputs] = useState<Record<ResearchInputType, string>>({
    topic: "",
    text: "",
    url: "",
  });
  const [focus, setFocus] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { streaming, draft, run, stop } = useAiStream();

  const selected = state.research.find((r) => r.id === selectedId) ?? state.research[0] ?? null;
  const config = TYPES[type];
  const value = inputs[type];

  const generate = async () => {
    const input = value.trim();
    if (input.length < 2) {
      toast.error("Enter something to research first.");
      return;
    }
    const result = await run({
      feature: "research",
      inputType: type,
      input: input.slice(0, 30_000),
      focus: focus.trim(),
      profile: state.settings,
    });
    if (result?.text.trim()) {
      const id = actions.addResearch({ inputType: type, input, focus: focus.trim(), output: result.text });
      setSelectedId(id);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Research Assistant"
        description="Give it a topic, a block of text or a web page. Get a structured brief you can edit and share."
      />

      <section className="rounded-2xl border bg-card p-5 shadow-card sm:p-6">
        <Tabs value={type} onValueChange={(v) => setType(v as ResearchInputType)}>
          <TabsList>
            {(Object.keys(TYPES) as ResearchInputType[]).map((t) => {
              const Icon = TYPES[t].icon;
              return (
                <TabsTrigger key={t} value={t}>
                  <Icon className="size-4" /> {TYPES[t].label}
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>

        <div className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="research-input">{config.label}</Label>
            {type === "text" ? (
              <Textarea
                id="research-input"
                rows={8}
                maxLength={30_000}
                value={value}
                placeholder={config.placeholder}
                onChange={(e) => setInputs((i) => ({ ...i, [type]: e.target.value }))}
              />
            ) : (
              <Input
                id="research-input"
                type={type === "url" ? "url" : "text"}
                maxLength={type === "url" ? 2000 : 500}
                value={value}
                placeholder={config.placeholder}
                onChange={(e) => setInputs((i) => ({ ...i, [type]: e.target.value }))}
              />
            )}
            <p className="text-xs text-muted-foreground">{config.hint}</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="research-focus">Focus (optional)</Label>
            <Input
              id="research-focus"
              maxLength={300}
              value={focus}
              placeholder="e.g. Implications for a 40-person sales team"
              onChange={(e) => setFocus(e.target.value)}
            />
          </div>
          {streaming ? (
            <Button variant="secondary" onClick={stop}>
              <Square /> Stop
            </Button>
          ) : (
            <Button onClick={generate} className="shadow-glow">
              <Sparkles /> Generate research brief
            </Button>
          )}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]">
        <section className="min-w-0 space-y-3">
          {streaming ? (
            draft ? (
              <AiOutput content={draft} streaming onSave={() => {}} />
            ) : (
              <p className="rounded-2xl border border-dashed p-10 text-center text-sm text-muted-foreground">
                AI is reading and analysing…
              </p>
            )
          ) : selected ? (
            <>
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  {TYPES[selected.inputType].label}
                </p>
                <p className="mt-1 line-clamp-2 text-sm font-medium [overflow-wrap:anywhere]">
                  {selected.input}
                </p>
              </div>
              <AiOutput
                key={selected.id}
                content={selected.output}
                label={`AI-generated ${formatDistanceToNow(selected.createdAt, { addSuffix: true })}`}
                onSave={(output) => actions.updateResearch(selected.id, output)}
              />
              <ResponsibleAiNote />
            </>
          ) : (
            <p className="rounded-2xl border border-dashed p-10 text-center text-sm text-muted-foreground">
              Your research brief will appear here.
            </p>
          )}
        </section>

        <aside className="h-fit rounded-2xl border bg-card p-5 shadow-card">
          <h2 className="text-base font-semibold">History</h2>
          {state.research.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">No research yet.</p>
          ) : (
            <ul className="mt-3 space-y-1">
              {state.research.map((r) => (
                <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setSelectedId(r.id)}
                    className={cn(
                      "min-w-0 rounded-lg px-3 py-2 text-left transition-colors hover:bg-accent",
                      selected?.id === r.id && "bg-accent",
                    )}
                  >
                    <p className="truncate text-sm">{r.input}</p>
                    <p className="text-xs text-muted-foreground">
                      {TYPES[r.inputType].label} ·{" "}
                      {formatDistanceToNow(r.createdAt, { addSuffix: true })}
                    </p>
                  </button>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Delete this research"
                    onClick={() => actions.deleteResearch(r.id)}
                  >
                    <Trash2 />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
