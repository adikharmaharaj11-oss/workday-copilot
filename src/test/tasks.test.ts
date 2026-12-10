import { describe, expect, it } from "vitest";

import type { Task } from "@/lib/store";
import { priorityScore, sortTasks } from "@/lib/tasks";

const today = "2026-12-10";
const task = (over: Partial<Task>): Task => ({
  id: over.title ?? "t",
  title: "t",
  notes: "",
  deadline: "",
  urgency: "medium",
  importance: "medium",
  estimateMinutes: 30,
  completed: false,
  createdAt: 0,
  completedAt: null,
  ...over,
});

describe("task prioritisation", () => {
  it("ranks higher urgency above lower urgency", () => {
    expect(priorityScore(task({ urgency: "high" }), today)).toBeGreaterThan(
      priorityScore(task({ urgency: "low" }), today),
    );
  });

  it("ranks higher importance above lower importance", () => {
    expect(priorityScore(task({ importance: "high" }), today)).toBeGreaterThan(
      priorityScore(task({ importance: "low" }), today),
    );
  });

  it("ranks nearer deadlines first, overdue highest", () => {
    const overdue = priorityScore(task({ deadline: "2026-12-08" }), today);
    const dueToday = priorityScore(task({ deadline: "2026-12-10" }), today);
    const nextWeek = priorityScore(task({ deadline: "2026-12-16" }), today);
    const none = priorityScore(task({}), today);
    expect(overdue).toBeGreaterThan(dueToday);
    expect(dueToday).toBeGreaterThan(nextWeek);
    expect(nextWeek).toBeGreaterThan(none);
  });

  it("lists open tasks by priority and completed tasks last", () => {
    const sorted = sortTasks(
      [
        task({ title: "done", urgency: "high", importance: "high", completed: true, completedAt: 1 }),
        task({ title: "low", urgency: "low", importance: "low" }),
        task({ title: "top", urgency: "high", importance: "high", deadline: "2026-12-10" }),
      ],
      today,
    );
    expect(sorted.map((t) => t.title)).toEqual(["top", "low", "done"]);
  });
});
