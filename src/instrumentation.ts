import { config } from "dotenv";

/**
 * Якщо в терміналі/IDE залишився старий DATABASE_URL (наприклад localhost),
 * Next за замовчуванням не перезаписує його з .env — тоді підключення до Neon не працює.
 * Тут примусово завантажуємо .env і .env.local з пріоритетом над зовнішнім env.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    config({ path: ".env", override: true });
    config({ path: ".env.local", override: true });
  }
}
