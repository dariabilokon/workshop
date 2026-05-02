import { Prisma } from "@/generated/prisma/client";

const generic =
  "Не вдалося підключитися до бази. Перевірте DATABASE_URL і чи застосовані міграції (npx prisma migrate deploy).";

export function formatDbError(error: unknown): string {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P1001") {
      return "Не вдається дійти до сервера БД (P1001). Перевірте: 1) у .env збережений саме рядок Neon (Cmd+S), а не шаблон з localhost; 2) на Vercel у Settings → Environment Variables є DATABASE_URL; 3) для Neon у рядку є sslmode=require; 4) інтернет / VPN не блокує AWS.";
    }
    if (error.code === "P2021") {
      return "У базі немає потрібних таблиць. Виконайте: npx prisma migrate deploy (до тієї ж бази, що в DATABASE_URL).";
    }
  }

  const msg = error instanceof Error ? error.message : String(error);

  if (/does not exist|relation.*not exist/i.test(msg)) {
    return "Таблиці не знайдені. Запустіть міграції: npx prisma migrate deploy";
  }

  if (process.env.NODE_ENV === "development") {
    return `${generic}\n\nТехнічні деталі: ${msg.slice(0, 500)}`;
  }

  return generic;
}
