"use server";

import { revalidatePath } from "next/cache";
import { TaskPriority } from "@/generated/prisma/enums";
import { getPrisma } from "@/lib/prisma";
import {
  parseTaskFromText,
  suggestTopTasks,
  generateDailyDigest,
  type TopPick,
} from "@/lib/ai/tasks";
import { taskToSnapshot } from "@/lib/task-mapper";

export async function createTaskFromText(text: string) {
  const parsed = await parseTaskFromText(text);
  await getPrisma().task.create({
    data: {
      title: parsed.title,
      rawInput: text.trim(),
      deadline: parsed.deadline,
      priority: parsed.priority,
      category: parsed.category,
    },
  });
  revalidatePath("/");
}

export async function toggleTaskComplete(id: string, completed: boolean) {
  await getPrisma().task.update({
    where: { id },
    data: { completed },
  });
  revalidatePath("/");
}

export async function updateTaskTitle(id: string, title: string) {
  const t = title.trim();
  if (!t) return;
  await getPrisma().task.update({
    where: { id },
    data: { title: t.slice(0, 500) },
  });
  revalidatePath("/");
}

const PRIORITY_LEVELS: TaskPriority[] = [
  TaskPriority.HIGH,
  TaskPriority.MEDIUM,
  TaskPriority.LOW,
];

export async function updateTaskPriority(id: string, priority: TaskPriority) {
  if (!PRIORITY_LEVELS.includes(priority)) return;
  await getPrisma().task.update({
    where: { id },
    data: { priority },
  });
  revalidatePath("/");
}

export async function updateTaskDeadline(id: string, deadlineIso: string | null) {
  let deadline: Date | null = null;
  if (deadlineIso != null && deadlineIso.trim() !== "") {
    const d = new Date(deadlineIso);
    if (Number.isNaN(d.getTime())) {
      return;
    }
    deadline = d;
  }
  await getPrisma().task.update({
    where: { id },
    data: { deadline },
  });
  revalidatePath("/");
}

export async function deleteTask(id: string) {
  await getPrisma().task.delete({ where: { id } });
  revalidatePath("/");
}

export async function getWhatToDoNow(): Promise<
  { ok: true; picks: TopPick[] } | { ok: false; error: string }
> {
  const active = await getPrisma().task.findMany({
    where: { completed: false },
  });
  if (active.length === 0) {
    return { ok: true, picks: [] };
  }
  const snapshots = active.map(taskToSnapshot);
  try {
    const picks = await suggestTopTasks(snapshots);
    return { ok: true, picks };
  } catch {
    return { ok: false, error: "Не вдалося отримати рекомендації" };
  }
}

export async function getDailyDigest(): Promise<
  { ok: true; text: string } | { ok: false; error: string }
> {
  const active = await getPrisma().task.findMany({
    where: { completed: false },
  });
  const snapshots = active.map(taskToSnapshot);
  try {
    const text = await generateDailyDigest(snapshots);
    return { ok: true, text };
  } catch {
    return { ok: false, error: "Не вдалося згенерувати план" };
  }
}
