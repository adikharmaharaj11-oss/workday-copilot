import { useSyncExternalStore } from "react";

export type Level = "low" | "medium" | "high";
export type PlanMode = "daily" | "weekly";
export type ResearchInputType = "topic" | "text" | "url";
export type Tone = "professional" | "friendly" | "concise";

export interface Task {
  id: string;
  title: string;
  notes: string;
  /** YYYY-MM-DD, or "" for no deadline */
  deadline: string;
  urgency: Level;
  importance: Level;
  estimateMinutes: number;
  completed: boolean;
  createdAt: number;
  completedAt: number | null;
}

export interface Plan {
  content: string;
  generatedAt: number;
}

export interface ResearchItem {
  id: string;
  inputType: ResearchInputType;
  input: string;
  focus: string;
  output: string;
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

export interface Activity {
  id: string;
  kind: "task" | "plan" | "research" | "chat";
  text: string;
  at: number;
}

export interface Settings {
  name: string;
  role: string;
  workStart: string;
  workEnd: string;
  tone: Tone;
}

export interface AppState {
  tasks: Task[];
  plans: Record<PlanMode, Plan | null>;
  research: ResearchItem[];
  chat: ChatMessage[];
  activity: Activity[];
  settings: Settings;
}

const KEY = "awpa-state-v1";

export const defaultState: AppState = {
  tasks: [],
  plans: { daily: null, weekly: null },
  research: [],
  chat: [],
  activity: [],
  settings: { name: "", role: "", workStart: "09:00", workEnd: "17:00", tone: "professional" },
};

let state: AppState = defaultState;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return;
    const saved = JSON.parse(raw) as Partial<AppState>;
    state = {
      ...defaultState,
      ...saved,
      plans: { ...defaultState.plans, ...saved.plans },
      settings: { ...defaultState.settings, ...saved.settings },
    };
  } catch {
    // Unreadable saved data: start fresh rather than crash.
  }
}

function update(fn: (s: AppState) => AppState) {
  load();
  state = fn(state);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked: keep working in memory.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  load();
  return state;
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getSnapshot, () => defaultState);
}

const newId = () => crypto.randomUUID();

function withActivity(s: AppState, kind: Activity["kind"], text: string): AppState {
  return {
    ...s,
    activity: [{ id: newId(), kind, text, at: Date.now() }, ...s.activity].slice(0, 40),
  };
}

export type TaskInput = Pick<
  Task,
  "title" | "notes" | "deadline" | "urgency" | "importance" | "estimateMinutes"
>;

export const actions = {
  addTask(input: TaskInput) {
    update((s) =>
      withActivity(
        {
          ...s,
          tasks: [
            ...s.tasks,
            { ...input, id: newId(), completed: false, createdAt: Date.now(), completedAt: null },
          ],
        },
        "task",
        `Added task “${input.title}”`,
      ),
    );
  },
  updateTask(id: string, input: TaskInput) {
    update((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...input } : t)) }));
  },
  toggleTask(id: string) {
    update((s) => {
      const task = s.tasks.find((t) => t.id === id);
      if (!task) return s;
      const completed = !task.completed;
      const next = {
        ...s,
        tasks: s.tasks.map((t) =>
          t.id === id ? { ...t, completed, completedAt: completed ? Date.now() : null } : t,
        ),
      };
      return completed ? withActivity(next, "task", `Completed “${task.title}”`) : next;
    });
  },
  deleteTask(id: string) {
    update((s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== id) }));
  },
  setPlan(mode: PlanMode, content: string, generated = false) {
    update((s) => {
      const next = {
        ...s,
        plans: {
          ...s.plans,
          [mode]: { content, generatedAt: generated ? Date.now() : (s.plans[mode]?.generatedAt ?? Date.now()) },
        },
      };
      return generated ? withActivity(next, "plan", `Generated a ${mode} schedule`) : next;
    });
  },
  clearPlan(mode: PlanMode) {
    update((s) => ({ ...s, plans: { ...s.plans, [mode]: null } }));
  },
  addResearch(item: Omit<ResearchItem, "id" | "createdAt">): string {
    const id = newId();
    const label = item.input.replace(/\s+/g, " ").slice(0, 60);
    update((s) =>
      withActivity(
        { ...s, research: [{ ...item, id, createdAt: Date.now() }, ...s.research].slice(0, 30) },
        "research",
        `Researched “${label}${item.input.length > 60 ? "…" : ""}”`,
      ),
    );
    return id;
  },
  updateResearch(id: string, output: string) {
    update((s) => ({
      ...s,
      research: s.research.map((r) => (r.id === id ? { ...r, output } : r)),
    }));
  },
  deleteResearch(id: string) {
    update((s) => ({ ...s, research: s.research.filter((r) => r.id !== id) }));
  },
  addChatMessage(role: ChatMessage["role"], content: string) {
    update((s) => {
      const next = { ...s, chat: [...s.chat, { id: newId(), role, content }] };
      if (role !== "user") return next;
      const label = content.replace(/\s+/g, " ").slice(0, 60);
      return withActivity(next, "chat", `Asked “${label}${content.length > 60 ? "…" : ""}”`);
    });
  },
  updateChatMessage(id: string, content: string) {
    update((s) => ({ ...s, chat: s.chat.map((m) => (m.id === id ? { ...m, content } : m)) }));
  },
  clearChat() {
    update((s) => ({ ...s, chat: [] }));
  },
  updateSettings(settings: Settings) {
    update((s) => ({ ...s, settings }));
  },
  clearAll() {
    update(() => defaultState);
  },
};
