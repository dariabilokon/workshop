"use server";

import { revalidatePath } from "next/cache";
import { getPrisma } from "@/lib/prisma";
import { insertTaskEventInGoogleCalendar } from "@/lib/google-calendar";
import { isGoogleCalendarEnvConfigured } from "@/lib/google-calendar-config";

export type AddToCalendarResult =
  | { ok: true }
  | { ok: false; error: string };

export async function addTaskToGoogleCalendar(
  taskId: string,
): Promise<AddToCalendarResult> {
  if (!isGoogleCalendarEnvConfigured()) {
    return { ok: false, error: "Google Calendar не налаштовано на сервері." };
  }

  const task = await getPrisma().task.findUnique({ where: { id: taskId } });
  if (!task) {
    return { ok: false, error: "Задачу не знайдено." };
  }
  if (!task.deadline) {
    return {
      ok: false,
      error: "Спочатку вкажи дедлайн — подія прив’язується до дати й часу.",
    };
  }

  const integration = await getPrisma().googleCalendarIntegration.findUnique({
    where: { id: "default" },
  });
  if (!integration?.refreshToken) {
    return {
      ok: false,
      error: "Підключи Google Календар (кнопка вгорі сторінки).",
    };
  }

  try {
    await insertTaskEventInGoogleCalendar({
      title: task.title,
      deadline: task.deadline,
    });
    return { ok: true };
  } catch (e) {
    console.error("[google-calendar]", e);
    return {
      ok: false,
      error: "Не вдалося створити подію. Перевір доступ у Google і спробуй ще раз.",
    };
  }
}

export async function disconnectGoogleCalendar(): Promise<void> {
  await getPrisma().googleCalendarIntegration.deleteMany({
    where: { id: "default" },
  });
  revalidatePath("/");
}
