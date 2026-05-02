import { TaskDashboard } from "@/components/TaskDashboard";
import type { Task } from "@/generated/prisma/client";
import { serializeTask } from "@/lib/task-serialize";
import { getAllTasks } from "@/lib/tasks/queries";

export const dynamic = "force-dynamic";

export default async function Home() {
  let tasks: Task[] = [];
  let dbError: string | null = null;
  try {
    tasks = await getAllTasks();
  } catch {
    tasks = [];
    dbError =
      "Не вдалося підключитися до бази. Додайте коректний DATABASE_URL (PostgreSQL, наприклад Neon або Vercel Postgres) і виконайте міграції.";
  }

  return (
    <TaskDashboard
      initialTasks={tasks.map(serializeTask)}
      dbError={dbError}
    />
  );
}
