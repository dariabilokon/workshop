import type { TaskPriority } from "@/generated/prisma/enums";
import type { TaskView } from "@/types/task";

export type TaskFilter = "active" | "completed" | "all";
export type TaskSort =
  | "deadline_asc"
  | "deadline_desc"
  | "priority_desc"
  | "priority_asc";

const priorityWeight: Record<TaskPriority, number> = {
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

export function filterTasks(tasks: TaskView[], filter: TaskFilter): TaskView[] {
  if (filter === "active") return tasks.filter((t) => !t.completed);
  if (filter === "completed") return tasks.filter((t) => t.completed);
  return tasks;
}

export function sortTasks(tasks: TaskView[], sort: TaskSort): TaskView[] {
  const copy = [...tasks];
  if (sort === "priority_desc") {
    copy.sort(
      (a, b) =>
        priorityWeight[b.priority] - priorityWeight[a.priority],
    );
    return copy;
  }
  if (sort === "priority_asc") {
    copy.sort(
      (a, b) =>
        priorityWeight[a.priority] - priorityWeight[b.priority],
    );
    return copy;
  }
  const asc = sort === "deadline_asc";
  copy.sort((a, b) => {
    const da = a.deadline ? new Date(a.deadline).getTime() : null;
    const db = b.deadline ? new Date(b.deadline).getTime() : null;
    if (da === null && db === null) return 0;
    if (da === null) return 1;
    if (db === null) return -1;
    return asc ? da - db : db - da;
  });
  return copy;
}

export function isOverdue(task: TaskView): boolean {
  if (task.completed || !task.deadline) return false;
  return new Date(task.deadline) < new Date();
}

/**
 * Активні задачі: спочатку з найближчими дедлайнами, без дати — в кінці (за пріоритетом).
 */
export function pickMostUrgentByDeadline(
  tasks: TaskView[],
  limit = 3,
): TaskView[] {
  const active = tasks.filter((t) => !t.completed);
  const withD = active.filter((t) => t.deadline);
  const withoutD = active.filter((t) => !t.deadline);
  withD.sort(
    (a, b) =>
      new Date(a.deadline!).getTime() - new Date(b.deadline!).getTime(),
  );
  withoutD.sort(
    (a, b) => priorityWeight[b.priority] - priorityWeight[a.priority],
  );
  return [...withD, ...withoutD].slice(0, limit);
}

export function formatDeadline(iso: string | null): string {
  if (!iso) return "Без дати";
  return new Intl.DateTimeFormat("uk-UA", {
    timeZone: "Europe/Kyiv",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}
