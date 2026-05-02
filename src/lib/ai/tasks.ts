import { generateObject } from "ai";
import { openai } from "@ai-sdk/openai";
import { z } from "zod";
import {
  TaskCategory,
  TaskPriority,
  type TaskCategory as TaskCategoryT,
  type TaskPriority as TaskPriorityT,
} from "@/generated/prisma/enums";

const model = openai("gpt-4o-mini");

function kyivDateContext(): string {
  const now = new Date();
  return new Intl.DateTimeFormat("uk-UA", {
    timeZone: "Europe/Kyiv",
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(now);
}

const parsedTaskSchema = z.object({
  title: z.string().min(1).max(500),
  deadlineIso: z.string().nullable(),
  priority: z.nativeEnum(TaskPriority),
  category: z.nativeEnum(TaskCategory),
});

export type ParsedTask = {
  title: string;
  deadline: Date | null;
  priority: TaskPriorityT;
  category: TaskCategoryT;
};

function normalizeDeadline(iso: string | null): Date | null {
  if (!iso || iso.trim() === "") return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function parseTaskFromText(raw: string): Promise<ParsedTask> {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error("Порожній текст");
  }

  try {
    const { object } = await generateObject({
      model,
      schema: parsedTaskSchema,
      prompt: `Ти парсер задач для українського таск-менеджера.

Поточна дата й час (Київ): ${kyivDateContext()}
ISO зараз: ${new Date().toISOString()}

Користувач написав природною мовою одну задачу. Витягни:
- title — коротка чітка назва українською
- deadlineIso — ISO 8601 дати/часу дедлайну, або null якщо не вказано чи невизначено
- priority — HIGH якщо явно терміново/дуже важливо; LOW якщо дрібниця/можна пізніше; інакше MEDIUM
- category — WORK (робота, проєкт, офіс, звіт); PERSONAL (спорт, дім, відпочинок, «поза роботою»); URGENT (зрив дедлайну, «зараз», критично, негайно)

Приклад: «Зробити звіт до п'ятниці, дуже важливо» → дедлайн на найближчу п'ятницю 18:00 Київ, priority HIGH, category WORK.

Ввід користувача:
"""
${trimmed}
"""`,
    });

    return {
      title: object.title.trim(),
      deadline: normalizeDeadline(object.deadlineIso),
      priority: object.priority as TaskPriorityT,
      category: object.category as TaskCategoryT,
    };
  } catch {
    return {
      title: trimmed.slice(0, 500),
      deadline: null,
      priority: TaskPriority.MEDIUM,
      category: TaskCategory.WORK,
    };
  }
}

export const taskSnapshotSchema = z.object({
  id: z.string(),
  title: z.string(),
  deadlineIso: z.string().nullable(),
  priority: z.nativeEnum(TaskPriority),
  category: z.nativeEnum(TaskCategory),
  completed: z.boolean(),
});

export type TaskSnapshot = z.infer<typeof taskSnapshotSchema>;

const topPicksSchema = z.object({
  picks: z
    .array(
      z.object({
        taskId: z.string(),
        reason: z.string().max(400),
      }),
    )
    .max(3),
});

export type TopPick = { taskId: string; reason: string };

export async function suggestTopTasks(
  tasks: TaskSnapshot[],
): Promise<TopPick[]> {
  if (tasks.length === 0) return [];

  try {
    const { object } = await generateObject({
      model,
      schema: topPicksSchema,
      prompt: `Ти коуч продуктивності. Поточна дата (Київ): ${kyivDateContext()}

Ось невиконані задачі (JSON). Обери до 3 найкращих для фокусу СЬОГОДНІ. Поясни українською коротко чому (1–2 речення на задачу). Використовуй лише taskId зі списку.

${JSON.stringify(tasks, null, 2)}`,
    });
    const allowed = new Set(tasks.map((t) => t.id));
    return object.picks.filter((p) => allowed.has(p.taskId)).slice(0, 3);
  } catch {
    return [];
  }
}

const digestSchema = z.object({
  plan: z.string().max(4000),
});

export async function generateDailyDigest(
  tasks: TaskSnapshot[],
): Promise<string> {
  if (tasks.length === 0) {
    return "Сьогодні у списку немає активних задач — можна відпочити або додати нові.";
  }

  try {
    const { object } = await generateObject({
      model,
      schema: digestSchema,
      prompt: `Склади короткий план дня українською на основі задач (з урахуванням дедлайнів і пріоритетів). Дата: ${kyivDateContext()}. Стиль: дружній, структурований список або абзаци, без води.

Задачі:
${JSON.stringify(tasks, null, 2)}`,
    });
    return object.plan.trim();
  } catch {
    return "Не вдалося згенерувати дайджест. Спробуй ще раз пізніше.";
  }
}
