import type { Task } from "@/generated/prisma/client";
import type { TaskView } from "@/types/task";

export function serializeTask(t: Task): TaskView {
  return {
    id: t.id,
    title: t.title,
    rawInput: t.rawInput,
    deadline: t.deadline?.toISOString() ?? null,
    priority: t.priority,
    category: t.category,
    completed: t.completed,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  };
}
