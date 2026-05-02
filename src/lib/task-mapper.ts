import type { TaskSnapshot } from "@/lib/ai/tasks";
import type { Task } from "@/generated/prisma/client";

export function taskToSnapshot(t: Task): TaskSnapshot {
  return {
    id: t.id,
    title: t.title,
    deadlineIso: t.deadline?.toISOString() ?? null,
    priority: t.priority,
    category: t.category,
    completed: t.completed,
  };
}
