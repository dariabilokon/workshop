import type { TaskCategory, TaskPriority } from "@/generated/prisma/enums";

/** Задача для клієнта (дати як ISO-рядки) */
export type TaskView = {
  id: string;
  title: string;
  rawInput: string | null;
  deadline: string | null;
  priority: TaskPriority;
  category: TaskCategory;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
};
