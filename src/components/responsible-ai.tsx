import { Eye, Lock, ShieldCheck, Target } from "lucide-react";

const POINTS = [
  {
    icon: Target,
    title: "Accuracy",
    text: "AI can be wrong, out of date or overconfident. Check facts, figures, dates and policies against trusted sources.",
  },
  {
    icon: Lock,
    title: "Privacy",
    text: "Your tasks, research and chats are saved only in this browser. Text you submit to an AI feature is sent to the AI service to produce a response, so leave out confidential or personal data.",
  },
  {
    icon: Eye,
    title: "Human oversight",
    text: "Treat AI output as a draft. You stay responsible for decisions, especially on HR, legal, financial and people matters.",
  },
] as const;

export function ResponsibleAiCard() {
  return (
    <section
      aria-labelledby="responsible-ai"
      className="rounded-2xl border border-primary/25 bg-card p-5 shadow-card sm:p-6"
    >
      <div className="flex items-center gap-2">
        <ShieldCheck className="size-5 text-primary" />
        <h2 id="responsible-ai" className="text-base font-semibold">
          Responsible AI
        </h2>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {POINTS.map((p) => (
          <div key={p.title} className="flex gap-3">
            <p.icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0">
              <p className="text-sm font-medium">{p.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{p.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function ResponsibleAiNote() {
  return (
    <p className="flex items-start gap-2 text-xs text-muted-foreground">
      <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" />
      <span>
        AI-generated content may be inaccurate. Verify important details, avoid sharing confidential
        data, and apply your own judgement before acting.
      </span>
    </p>
  );
}
