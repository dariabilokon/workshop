import { TaskDashboard } from "@/components/TaskDashboard";
import type { Task } from "@/generated/prisma/client";
import { formatDbError } from "@/lib/db-error-message";
import { getGoogleCalendarUiMode } from "@/lib/google-calendar-ui";
import { serializeTask } from "@/lib/task-serialize";
import { getAllTasks } from "@/lib/tasks/queries";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams?: Promise<{ gcal_connected?: string }>;
};

export default async function Home({ searchParams }: PageProps) {
  const sp = (await searchParams) ?? {};
  const justConnected = sp.gcal_connected === "1";

  if (!process.env.DATABASE_URL?.trim()) {
    return (
      <TaskDashboard
        initialTasks={[]}
        dbError="Додайте DATABASE_URL у Vercel: Settings → Environment Variables (Production і Preview), збережіть і зробіть Redeploy. Рядок підключення до PostgreSQL (Neon, Vercel Postgres тощо)."
        googleCalendar={{ mode: "hidden", justConnected: false }}
        googleCalendarExportEnabled={false}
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

  let googleCalendarMode = await getGoogleCalendarUiMode();
  if (dbError && tasks.length === 0) {
    googleCalendarMode = "hidden";
  }

  return (
    <TaskDashboard
      initialTasks={tasks.map(serializeTask)}
      dbError={dbError}
      googleCalendar={{
        mode: googleCalendarMode,
        justConnected,
      }}
      googleCalendarExportEnabled={googleCalendarMode === "connected"}
    />
  );
}
