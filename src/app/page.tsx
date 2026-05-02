import { TaskDashboard } from "@/components/TaskDashboard";
import type { Task } from "@/generated/prisma/client";
import { formatDbError } from "@/lib/db-error-message";
import { serializeTask } from "@/lib/task-serialize";
import { getAllTasks } from "@/lib/tasks/queries";

export const dynamic = "force-dynamic";

export default async function Home() {
  if (!process.env.DATABASE_URL?.trim()) {
    return (
      <TaskDashboard
        initialTasks={[]}
        dbError="Додайте DATABASE_URL у Vercel: Settings → Environment Variables (Production і Preview), збережіть і зробіть Redeploy. Рядок підключення до PostgreSQL (Neon, Vercel Postgres тощо)."
      />
    );
  }

  let tasks: Task[] = [];
  let dbError: string | null = null;
  try {
    tasks = await getAllTasks();
  } catch (e) {
    tasks = [];
    dbError = formatDbError(e);
  }

  return (
    <TaskDashboard
      initialTasks={tasks.map(serializeTask)}
      dbError={dbError}
    />
  );
}
