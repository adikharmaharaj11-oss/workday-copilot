import { createFileRoute, useHydrated } from "@tanstack/react-router";
import { format, formatDistanceToNow, parseISO } from "date-fns";
import { CalendarClock, Clock, Pencil, Plus, Sparkles, Square, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AiOutput } from "@/components/ai-output";
import { PageHeader } from "@/components/page-header";
import { ResponsibleAiNote } from "@/components/responsible-ai";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useAiStream } from "@/lib/ai-client";
import { todayIso, todayLong } from "@/lib/dates";
import { pageHead } from "@/lib/seo";
import { actions, useAppState, type Level, type PlanMode, type Task, type TaskInput } from "@/lib/store";
import { daysUntil, priorityLabel, priorityScore, sortTasks } from "@/lib/tasks";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/planner")({
  head: () =>
    pageHead(
      "Task Planner",
      "Add your tasks and let AI build a daily or weekly schedule prioritised by urgency, importance and deadlines.",
    ),
  component: Planner,
});

const EMPTY: TaskInput = {
  title: "",
  notes: "",
  deadline: "",
  urgency: "medium",
  importance: "medium",
  estimateMinutes: 30,
};

const LEVELS: Level[] = ["high", "medium", "low"];
const LEVEL_STYLE: Record<Level, string> = {
  high: "bg-primary/15 text-primary-foreground",
  medium: "bg-warning/15 text-warning",
  low: "bg-muted text-muted-foreground",
};

function LevelSelect({
  id,
  value,
  onChange,
}: {
  id: string;
  value: Level;
  onChange: (v: Level) => void;
}) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as Level)}>
      <SelectTrigger id={id} className="w-full capitalize">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {LEVELS.map((l) => (
          <SelectItem key={l} value={l} className="capitalize">
            {l}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function TaskForm({
  initial,
  submitLabel,
  idPrefix,
  onSubmit,
}: {
  initial: TaskInput;
  submitLabel: string;
  idPrefix: string;
  onSubmit: (input: TaskInput) => void;
}) {
  const [form, setForm] = useState(initial);
  const set = <K extends keyof TaskInput>(key: K, value: TaskInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const title = form.title.trim();
    if (!title) {
      toast.error("Give the task a title.");
      return;
    }
    onSubmit({ ...form, title, notes: form.notes.trim() });
    setForm(initial);
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-title`}>Task</Label>
        <Input
          id={`${idPrefix}-title`}
          value={form.title}
          maxLength={200}
          placeholder="e.g. Prepare Q1 budget review"
          onChange={(e) => set("title", e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-notes`}>Notes (optional)</Label>
        <Textarea
          id={`${idPrefix}-notes`}
          value={form.notes}
          maxLength={1000}
          rows={2}
          placeholder="Context the AI should know: dependencies, people involved…"
          onChange={(e) => set("notes", e.target.value)}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-urgency`}>Urgency</Label>
          <LevelSelect id={`${idPrefix}-urgency`} value={form.urgency} onChange={(v) => set("urgency", v)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-importance`}>Importance</Label>
          <LevelSelect
            id={`${idPrefix}-importance`}
            value={form.importance}
            onChange={(v) => set("importance", v)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-deadline`}>Deadline</Label>
          <Input
            id={`${idPrefix}-deadline`}
            type="date"
            value={form.deadline}
            onChange={(e) => set("deadline", e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-estimate`}>Estimate (minutes)</Label>
          <Input
            id={`${idPrefix}-estimate`}
            type="number"
            min={0}
            max={10000}
            step={5}
            value={form.estimateMinutes}
            onChange={(e) =>
              set("estimateMinutes", Math.min(10000, Math.max(0, Number(e.target.value) || 0)))
            }
          />
        </div>
      </div>
      <Button type="submit" className="w-full">
        <Plus /> {submitLabel}
      </Button>
    </form>
  );
}

function TaskRow({ task, today, onEdit }: { task: Task; today: string; onEdit: () => void }) {
  const days = task.deadline && today ? daysUntil(task.deadline, today) : null;
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 py-3.5">
      <Checkbox
        className="mt-0.5"
        checked={task.completed}
        onCheckedChange={() => actions.toggleTask(task.id)}
        aria-label={`Mark “${task.title}” as ${task.completed ? "not completed" : "completed"}`}
      />
      <div className="min-w-0">
        <p
          className={cn(
            "text-sm font-medium [overflow-wrap:anywhere]",
            task.completed && "text-muted-foreground line-through",
          )}
        >
          {task.title}
        </p>
        {task.notes && (
          <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{task.notes}</p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
          {!task.completed && today && (
            <span className="rounded-full border border-primary/40 px-2 py-0.5 font-medium">
              {priorityLabel(priorityScore(task, today))} priority
            </span>
          )}
          <span className={cn("rounded-full px-2 py-0.5 capitalize", LEVEL_STYLE[task.urgency])}>
            {task.urgency} urgency
          </span>
          <span className={cn("rounded-full px-2 py-0.5 capitalize", LEVEL_STYLE[task.importance])}>
            {task.importance} importance
          </span>
          {task.deadline && (
            <span
              className={cn(
                "inline-flex items-center gap-1 text-muted-foreground",
                !task.completed && days !== null && days < 0 && "font-medium text-destructive",
              )}
            >
              <CalendarClock className="size-3.5" />
              {format(parseISO(task.deadline), "d MMM")}
              {!task.completed && days !== null && days < 0 && " · overdue"}
            </span>
          )}
          {task.estimateMinutes > 0 && (
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <Clock className="size-3.5" />
              {task.estimateMinutes} min
            </span>
          )}
        </div>
      </div>
      <div className="flex shrink-0 gap-0.5">
        <Button size="icon" variant="ghost" onClick={onEdit} aria-label={`Edit “${task.title}”`}>
          <Pencil />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          onClick={() => {
            actions.deleteTask(task.id);
            toast.success("Task deleted");
          }}
          aria-label={`Delete “${task.title}”`}
        >
          <Trash2 />
        </Button>
      </div>
    </li>
  );
}

function Planner() {
  const state = useAppState();
  const hydrated = useHydrated();
  const today = hydrated ? todayIso() : "";
  const [mode, setMode] = useState<PlanMode>("daily");
  const [editing, setEditing] = useState<Task | null>(null);
  const { streaming, draft, run, stop } = useAiStream();
  const [runningMode, setRunningMode] = useState<PlanMode | null>(null);

  const tasks = sortTasks(state.tasks, today || "1970-01-01");
  const open = tasks.filter((t) => !t.completed);
  const plan = state.plans[mode];
  const showStream = streaming && runningMode === mode;

  const generate = async () => {
    if (open.length === 0) {
      toast.error("Add at least one open task first.");
      return;
    }
    const target = mode;
    setRunningMode(target);
    const result = await run({
      feature: "planner",
      mode: target,
      today: todayLong(),
      workStart: state.settings.workStart,
      workEnd: state.settings.workEnd,
      profile: state.settings,
      tasks: open.slice(0, 60).map((t) => ({
        title: t.title,
        notes: t.notes,
        deadline: t.deadline,
        urgency: t.urgency,
        importance: t.importance,
        estimateMinutes: t.estimateMinutes,
      })),
    });
    setRunningMode(null);
    if (result?.text.trim()) actions.setPlan(target, result.text, true);
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Task Planner"
        description="Add what's on your plate. AI weighs urgency, importance and deadlines to build a realistic schedule."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <section className="h-fit rounded-2xl border bg-card p-5 shadow-card sm:p-6">
          <h2 className="mb-4 text-base font-semibold">New task</h2>
          <TaskForm
            initial={EMPTY}
            idPrefix="new"
            submitLabel="Add task"
            onSubmit={(input) => {
              actions.addTask(input);
              toast.success("Task added");
            }}
          />
        </section>

        <section className="rounded-2xl border bg-card p-5 shadow-card sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold">Your tasks</h2>
            <p className="text-xs text-muted-foreground">
              {open.length} open · {tasks.length - open.length} completed
            </p>
          </div>
          {tasks.length === 0 ? (
            <p className="mt-6 rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
              No tasks yet. Add your first task to get started.
            </p>
          ) : (
            <ul className="mt-2 divide-y">
              {tasks.map((t) => (
                <TaskRow key={t.id} task={t} today={today} onEdit={() => setEditing(t)} />
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="rounded-2xl border bg-card p-5 shadow-card sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-base font-semibold">AI schedule</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Built from your open tasks and working hours ({state.settings.workStart}–
              {state.settings.workEnd}).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Tabs value={mode} onValueChange={(v) => setMode(v as PlanMode)}>
              <TabsList>
                <TabsTrigger value="daily">Daily</TabsTrigger>
                <TabsTrigger value="weekly">Weekly</TabsTrigger>
              </TabsList>
            </Tabs>
            {streaming ? (
              <Button variant="secondary" onClick={stop}>
                <Square /> Stop
              </Button>
            ) : (
              <Button onClick={generate} className="shadow-glow">
                <Sparkles /> {plan ? "Regenerate" : "Generate"} {mode} plan
              </Button>
            )}
          </div>
        </div>

        <div className="mt-5 space-y-3">
          {showStream ? (
            draft ? (
              <AiOutput content={draft} streaming onSave={() => {}} />
            ) : (
              <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                AI is prioritising your tasks…
              </p>
            )
          ) : plan ? (
            <>
              <AiOutput
                key={`${mode}-${plan.generatedAt}`}
                content={plan.content}
                label={`AI-generated ${formatDistanceToNow(plan.generatedAt, { addSuffix: true })}`}
                onSave={(content) => actions.setPlan(mode, content)}
              />
              <ResponsibleAiNote />
            </>
          ) : (
            <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
              No {mode} plan yet. Add tasks, then generate one.
            </p>
          )}
        </div>
      </section>

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit task</DialogTitle>
            <DialogDescription>Update the details, then save.</DialogDescription>
          </DialogHeader>
          {editing && (
            <TaskForm
              key={editing.id}
              initial={{
                title: editing.title,
                notes: editing.notes,
                deadline: editing.deadline,
                urgency: editing.urgency,
                importance: editing.importance,
                estimateMinutes: editing.estimateMinutes,
              }}
              idPrefix="edit"
              submitLabel="Save changes"
              onSubmit={(input) => {
                actions.updateTask(editing.id, input);
                setEditing(null);
                toast.success("Task updated");
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
