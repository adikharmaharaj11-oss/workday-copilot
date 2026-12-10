import { Link, createFileRoute, useHydrated } from "@tanstack/react-router";
import { format, formatDistanceToNow, subDays } from "date-fns";
import {
  AlarmClock,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  ListTodo,
  MessagesSquare,
  SearchCheck,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { ResponsibleAiCard } from "@/components/responsible-ai";
import { Button } from "@/components/ui/button";
import { todayIso } from "@/lib/dates";
import { pageHead } from "@/lib/seo";
import { useAppState, type Activity } from "@/lib/store";
import { daysUntil, priorityLabel, priorityScore, sortTasks } from "@/lib/tasks";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Dashboard",
      "Your productivity at a glance: open tasks, completion rate, AI research and recent activity.",
    ),
  component: Dashboard,
});

const ACTIVITY_ICON: Record<Activity["kind"], LucideIcon> = {
  task: ListTodo,
  plan: CalendarCheck,
  research: SearchCheck,
  chat: MessagesSquare,
};

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  accent = false,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  hint: string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-card">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{label}</p>
        <span
          className={
            accent
              ? "grid size-9 place-items-center rounded-lg bg-gradient-primary text-primary-foreground shadow-glow"
              : "grid size-9 place-items-center rounded-lg bg-muted text-muted-foreground"
          }
        >
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-3 font-display text-3xl font-semibold tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

function Dashboard() {
  const state = useAppState();
  const hydrated = useHydrated();
  const today = hydrated ? todayIso() : "";

  const open = state.tasks.filter((t) => !t.completed);
  const done = state.tasks.filter((t) => t.completed);
  const rate = state.tasks.length ? Math.round((done.length / state.tasks.length) * 100) : 0;
  const dueSoon = today
    ? open.filter((t) => {
        const d = t.deadline ? daysUntil(t.deadline, today) : null;
        return d !== null && d <= 3;
      })
    : [];
  const overdue = dueSoon.filter((t) => (daysUntil(t.deadline, today) ?? 0) < 0).length;
  const top = today ? sortTasks(open, today).slice(0, 4) : [];
  const questions = state.chat.filter((m) => m.role === "user").length;

  const week = hydrated
    ? Array.from({ length: 7 }, (_, i) => {
        const day = subDays(new Date(), 6 - i);
        const key = format(day, "yyyy-MM-dd");
        return {
          label: format(day, "EEE"),
          count: done.filter((t) => t.completedAt && format(t.completedAt, "yyyy-MM-dd") === key)
            .length,
        };
      })
    : [];
  const weekMax = Math.max(1, ...week.map((d) => d.count));
  const name = state.settings.name.trim();

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        title={name ? `Welcome back, ${name}` : "Welcome back"}
        description={
          hydrated
            ? `${format(new Date(), "EEEE, d MMMM")} · Here is where your work stands.`
            : "Here is where your work stands."
        }
      >
        <Button asChild>
          <Link to="/planner">
            <CalendarCheck /> Plan my day
          </Link>
        </Button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={ListTodo}
          label="Open tasks"
          value={String(open.length)}
          hint={`${state.tasks.length} tasks in total`}
          accent
        />
        <StatCard
          icon={TrendingUp}
          label="Completion rate"
          value={`${rate}%`}
          hint={`${done.length} completed`}
        />
        <StatCard
          icon={AlarmClock}
          label="Due within 3 days"
          value={String(dueSoon.length)}
          hint={overdue ? `${overdue} overdue` : "Nothing overdue"}
        />
        <StatCard
          icon={SearchCheck}
          label="AI assists"
          value={String(state.research.length + questions)}
          hint={`${state.research.length} research briefs · ${questions} chat questions`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border bg-card p-5 shadow-card sm:p-6 lg:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold">Top priorities</h2>
            <Button asChild variant="ghost" size="sm">
              <Link to="/planner">
                All tasks <ArrowRight />
              </Link>
            </Button>
          </div>
          {top.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed p-8 text-center">
              <p className="text-sm text-muted-foreground">
                No open tasks yet. Add your tasks and let AI build your schedule.
              </p>
              <Button asChild className="mt-4" variant="secondary">
                <Link to="/planner">Add a task</Link>
              </Button>
            </div>
          ) : (
            <ul className="mt-4 divide-y">
              {top.map((t) => {
                const days = t.deadline ? daysUntil(t.deadline, today) : null;
                return (
                  <li key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{t.title}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {days === null
                          ? "No deadline"
                          : days < 0
                            ? `Overdue by ${-days} day${days === -1 ? "" : "s"}`
                            : days === 0
                              ? "Due today"
                              : `Due in ${days} day${days === 1 ? "" : "s"}`}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-primary/15 px-2.5 py-1 text-xs font-medium text-primary-foreground">
                      {priorityLabel(priorityScore(t, today))}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}

          <h3 className="mt-8 text-sm font-medium text-muted-foreground">
            Tasks completed, last 7 days
          </h3>
          <div className="mt-3 flex h-32 items-end gap-2" aria-hidden={week.length === 0}>
            {week.map((d) => (
              <div key={d.label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                <span className="text-xs tabular-nums text-muted-foreground">{d.count}</span>
                <div
                  className={
                    d.count
                      ? "w-full max-w-10 rounded-md bg-gradient-primary"
                      : "w-full max-w-10 rounded-md bg-muted"
                  }
                  style={{ height: `${Math.max(6, (d.count / weekMax) * 72)}%` }}
                />
                <span className="text-xs text-muted-foreground">{d.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border bg-card p-5 shadow-card sm:p-6">
          <h2 className="text-base font-semibold">Recent activity</h2>
          {state.activity.length === 0 ? (
            <p className="mt-6 text-sm text-muted-foreground">
              Your activity will appear here as you add tasks and use the AI tools.
            </p>
          ) : (
            <ul className="mt-4 space-y-4">
              {state.activity.slice(0, 8).map((a) => {
                const Icon = ACTIVITY_ICON[a.kind];
                return (
                  <li key={a.id} className="flex gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted">
                      <Icon className="size-4 text-primary" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm [overflow-wrap:anywhere]">{a.text}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDistanceToNow(a.at, { addSuffix: true })}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {(
          [
            { to: "/planner", icon: CalendarCheck, title: "Task Planner", text: "Turn your task list into a prioritised daily or weekly schedule." },
            { to: "/research", icon: SearchCheck, title: "Research Assistant", text: "Summarise a topic, pasted text or a web page into insights and actions." },
            { to: "/chat", icon: MessagesSquare, title: "AI Chat", text: "Draft emails and reports, brainstorm, and get help with HR questions." },
          ] as const
        ).map((q) => (
          <Link
            key={q.to}
            to={q.to}
            className="group rounded-2xl border bg-card p-5 shadow-card transition-colors hover:border-primary/50"
          >
            <q.icon className="size-5 text-primary" />
            <p className="mt-3 flex items-center gap-1.5 text-sm font-semibold">
              {q.title}
              <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{q.text}</p>
          </Link>
        ))}
      </div>

      <ResponsibleAiCard />
    </div>
  );
}
