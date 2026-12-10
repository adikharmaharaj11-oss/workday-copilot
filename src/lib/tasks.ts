import type { Level, Task } from "./store";

const LEVEL_WEIGHT: Record<Level, number> = { low: 1, medium: 2, high: 3 };

/** Whole days from `todayIso` to `deadlineIso` (both YYYY-MM-DD); negative when overdue. */
export function daysUntil(deadlineIso: string, todayIso: string): number | null {
  const parse = (iso: string) => {
    const [y, m, d] = iso.split("-").map(Number);
    if (!y || !m || !d) return null;
    return Date.UTC(y, m - 1, d);
  };
  const a = parse(deadlineIso);
  const b = parse(todayIso);
  if (a === null || b === null) return null;
  return Math.round((a - b) / 86_400_000);
}

/** Higher = do sooner. Combines urgency, importance and how close the deadline is. */
export function priorityScore(
  task: Pick<Task, "urgency" | "importance" | "deadline">,
  todayIso: string,
): number {
  let score = LEVEL_WEIGHT[task.urgency] * 3 + LEVEL_WEIGHT[task.importance] * 3;
  const days = task.deadline ? daysUntil(task.deadline, todayIso) : null;
  if (days !== null) {
    if (days < 0) score += 8;
    else if (days === 0) score += 6;
    else if (days <= 2) score += 4;
    else if (days <= 7) score += 2;
  }
  return score;
}

export function priorityLabel(score: number): "Critical" | "High" | "Medium" | "Low" {
  if (score >= 20) return "Critical";
  if (score >= 15) return "High";
  if (score >= 10) return "Medium";
  return "Low";
}

/** Open tasks first by priority (highest first), then completed tasks, newest first. */
export function sortTasks(tasks: Task[], todayIso: string): Task[] {
  return [...tasks].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    if (a.completed) return (b.completedAt ?? 0) - (a.completedAt ?? 0);
    const diff = priorityScore(b, todayIso) - priorityScore(a, todayIso);
    if (diff !== 0) return diff;
    if (a.deadline && b.deadline && a.deadline !== b.deadline) {
      return a.deadline < b.deadline ? -1 : 1;
    }
    if (a.deadline !== b.deadline) return a.deadline ? -1 : 1;
    return a.createdAt - b.createdAt;
  });
}
