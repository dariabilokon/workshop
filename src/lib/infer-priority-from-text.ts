import { TaskPriority } from "@/generated/prisma/enums";

/**
 * Пріоритет лише з тексту (укр. + рос.):
 * робота / бізнес → HIGH, особисте / дозвілля → LOW, інакше MEDIUM.
 * При рівних сигналах — MEDIUM.
 */

/** Цілі токени (після split по роздільниках) */
const WORK_TOKENS = new Set([
  "робота",
  "роботу",
  "роботі",
  "роботе",
  "работа",
  "работе",
  "работу",
  "офіс",
  "офис",
  "проєкт",
  "проект",
  "звіт",
  "отчет",
  "клієнт",
  "клиент",
  "дедлайн",
  "deadline",
  "презентація",
  "презентацію",
  "мітинг",
  "митинг",
  "standup",
  "код",
  "рев'ю",
  "ревью",
  "тикет",
  "jira",
  "продаж",
  "маркетинг",
  "бізнес",
  "бизнес",
  "slack",
  "kpi",
  "контракт",
  "службова",
  "службове",
  "зарплата",
  "зарплату",
  "корпоратив",
  "продукт",
  "продукту",
  "продуктом",
  "продукті",
  "продукте",
  "стратегія",
  "стратегію",
  "стратегії",
  "стратегією",
  "roadmap",
  "беклог",
  "бэклог",
  "реліз",
  "релиз",
  "фіча",
  "фича",
  "спринт",
  "візія",
  "визия",
  "метрик",
  "аналітик",
  "аналитик",
  "ux",
  "ui",
]);

/** Підрядки в тексті (фрази / корені) — ловлять відмінки (продукту, стратегію) */
const WORK_SUBSTRINGS = [
  "продукт", // продукту, продуктовий, product
  "стратег", // стратегію, стратегічн
  "звітність",
  "зустріч з клієнт",
  "зустріч із клієнт",
  "зустріч з керівник",
  "зустріч із керівник",
  "зустріч з команд",
  "зустріч із команд",
  "встреча с клиент",
  "встреча с руковод",
  "кодрев'ю",
  "кодревью",
  "продуктов", // продуктовий менеджер, product
  "стратегия", // рос.
];

const PERSONAL_TOKENS = new Set([
  "покупки",
  "покупка",
  "магазин",
  "супермаркет",
  "тренування",
  "тренировка",
  "спортзал",
  "фітнес",
  "фитнес",
  "йога",
  "відпочинок",
  "отдых",
  "релакс",
  "кіно",
  "кино",
  "серіал",
  "сериал",
  "сон",
  "хобі",
  "хобби",
  "вечеря",
  "ужин",
  "прибирання",
  "уборка",
  "відпустка",
  "отпуск",
  "сауна",
  "басейн",
  "плавання",
  "плаванье",
  "друзі",
  "друзья",
  "сім'я",
  "семья",
  "легка",
  "легку",
  "легке",
  "легкой",
]);

const PERSONAL_SUBSTRINGS = [
  "відпочити",
  "отдохнуть",
  "прогулянка",
  "погуляти",
  "легка задача",
  "легку задачу",
  "легке завдання",
  "спати",
  "спать",
  "сімейн",
  "семейн",
  "домашн",
  "прибрати дім",
  "відпочин",
];

function tokenize(raw: string): string[] {
  return raw
    .toLowerCase()
    .split(/[\s,.;:!?…«»()—\-]+/u)
    .map((t) => t.replace(/^[''"]+|[''"]+$/g, ""))
    .filter(Boolean);
}

function scoreWork(text: string): number {
  const lower = text.toLowerCase();
  let s = 0;
  for (const t of tokenize(text)) {
    if (WORK_TOKENS.has(t)) s += 1;
  }
  for (const sub of WORK_SUBSTRINGS) {
    if (lower.includes(sub)) s += 1;
  }
  return s;
}

function scorePersonal(text: string): number {
  const lower = text.toLowerCase();
  let s = 0;
  for (const t of tokenize(text)) {
    if (PERSONAL_TOKENS.has(t)) s += 1;
  }
  for (const sub of PERSONAL_SUBSTRINGS) {
    if (lower.includes(sub)) s += 1;
  }
  return s;
}

export function inferPriorityFromText(raw: string): TaskPriority {
  const trimmed = raw.trim();
  if (!trimmed) return TaskPriority.MEDIUM;

  const w = scoreWork(trimmed);
  const p = scorePersonal(trimmed);

  if (w === 0 && p === 0) return TaskPriority.MEDIUM;
  if (w > p) return TaskPriority.HIGH;
  if (p > w) return TaskPriority.LOW;
  return TaskPriority.MEDIUM;
}
