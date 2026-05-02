import { generateObject } from "ai";
import { openai } from "@ai-sdk/openai";
import { z } from "zod";
import {
  TaskCategory,
  TaskPriority,
  type TaskCategory as TaskCategoryT,
  type TaskPriority as TaskPriorityT,
} from "@/generated/prisma/enums";
import { tryHeuristicUkrainianDeadline } from "@/lib/parse-ukrainian-deadline";
import { inferPriorityFromText } from "@/lib/infer-priority-from-text";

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

function normalizeDeadline(iso: string | null | undefined): Date | null {
  if (iso == null) return null;
  const s = String(iso).trim();
  if (!s) return null;

  let d = new Date(s);
  if (!Number.isNaN(d.getTime())) return d;

  const withT = /^\d{4}-\d{2}-\d{2}\s+\d/.test(s)
    ? s.replace(/^(\d{4}-\d{2}-\d{2})\s+/, "$1T")
    : s;
  d = new Date(withT);
  if (!Number.isNaN(d.getTime())) return d;

  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (m) {
    d = new Date(`${m[1]}-${m[2]}-${m[3]}T12:00:00+02:00`);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  return null;
}

function textProbablyHasDeadlineHint(raw: string): boolean {
  return /[0123]?\d\s+(січня|лютого|березня|квітня|травня|червня|липня|серпня|вересня|жовтня|листопада|грудня)|\d{1,2}[./]\d{1,2}|сьогодні|завтра|післязавтра|понеділок|вівторок|серед|четвер|п\W*ятниц|субот|неді|до\s+(п\W*ятниц|понеділок)|на\s+(п\W*ятниц|понеділок)/iu.test(
    raw,
  );
}

async function refineDeadlineWithLLM(raw: string): Promise<Date | null> {
  try {
    const { object } = await generateObject({
      model,
      schema: z.object({
        deadlineIso: z.string().nullable(),
      }),
      prompt: `Ти витягуєш лише дедлайн з українського тексту задачі.

Зараз (Europe/Kyiv): ${kyivDateContext()}
Поточний ISO UTC: ${new Date().toISOString()}

Поверни deadlineIso:
- Строго ISO 8601 з офсетом +02:00 або +03:00 для Києва, наприклад 2026-05-03T19:00:00+02:00
- Якщо часу немає — постав 18:00
- Якщо дати немає зовсім — null

Приклади:
- «Вечеря, 3 травня 19:00» → 2026-05-03T19:00:00+02:00 (рік поточний або наступний, якщо дата вже минула)
- «у понеділок» → найближчий понеділок 18:00
- «завтра о 10» → завтра 10:00
- «нагадати сьогодні» → сьогодні 18:00

Текст:
"""
${raw}
"""`,
    });
    return normalizeDeadline(object.deadlineIso);
  } catch {
    return null;
  }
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
      prompt: `Ти парсер задач для українського таск-менеджера. Часова зона дедлайнів: Europe/Kyiv (EET, +02:00).

Поточна дата й час у Києві: ${kyivDateContext()}
ISO зараз (UTC): ${new Date().toISOString()}

Користувач написав природною мовою одну задачу. Витягни:
- title — коротка чітка назва українською (без повтору дати в назві, якщо вона лише для дедлайну)
- deadlineIso — ОБОВ’ЯЗКОВО заповни, якщо в тексті є будь-яка дата, час або відносний термін (сьогодні, завтра, у п’ятницю, до понеділка, 3 травня, 15.05, 2026-04-01). Формат: ISO 8601 з офсетом +02:00, наприклад 2026-05-03T19:00:00+02:00. Якщо часу немає — використай 18:00. «сьогодні» = поточний календарний день у Києві. Якщо дати/терміну зовсім немає — null.
- priority — орієнтовно (далі перерахується з тексту правилами застосунку); для узгодженості можеш ставити HIGH для роботи, LOW для відпочинку/покупок, MEDIUM для іншого
- category — WORK (робота, проєкт, офіс, звіт, візія продукту); PERSONAL (спорт, дім, відпочинок, вечеря, «поза роботою»); URGENT (зрив дедлайну, «зараз», критично, негайно)

Правила для дат українською:
- «3 травня 19:00» → конкретна дата поточного або наступного року (якщо вже минула в цьому році — наступний рік)
- «15.05 о 14:00» або «15/05» → день.місяць (+рік за потреби)
- «сьогодні» → сьогоднішня дата в Києві (час за замовчуванням 18:00, якщо не вказано)
- «завтра», «післязавтра» → від сьогоднішньої дати в Києві
- «у понеділок», «на п’ятницю», «в понеділок» → найближчий такий день тижня від сьогодні (якщо сьогодні цей день і час не минув — можна сьогодні)
- «до п’ятниці» → найближча п’ятниця 18:00

Приклади:
- «Зробити звіт до п'ятниці, дуже важливо» → deadlineIso на найближчу п'ятницю 18:00 +02:00, priority HIGH, category WORK.
- «Вечеря, 3 травня 19:00» → deadlineIso 3 травня 19:00 поточного року (+02:00), title про вечерю.

Ввід користувача:
"""
${trimmed}
"""`,
    });

    let deadline =
      normalizeDeadline(object.deadlineIso) ??
      tryHeuristicUkrainianDeadline(trimmed);

    if (!deadline && textProbablyHasDeadlineHint(trimmed)) {
      deadline = await refineDeadlineWithLLM(trimmed);
    }

    const priority = inferPriorityFromText(trimmed);

    return {
      title: object.title.trim(),
      deadline,
      priority,
      category: object.category as TaskCategoryT,
    };
  } catch {
    return {
      title: trimmed.slice(0, 500),
      deadline: tryHeuristicUkrainianDeadline(trimmed),
      priority: inferPriorityFromText(trimmed),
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
