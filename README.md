# Zero-UI AI таск-менеджер

Next.js (App Router) + Prisma + PostgreSQL + OpenAI. Задачі додаються одним реченням; модель витягує назву, дедлайн, пріоритет і категорію з тегами «батарфляй» / «купаємось» / «ііі оп».

## Локальний запуск

1. Скопіюйте змінні середовища:

   ```bash
   cp .env.example .env
   ```

2. Вкажіть робочий `DATABASE_URL` і `OPENAI_API_KEY`.

3. Застосуйте схему до бази (один з варіантів):

   ```bash
   npx prisma migrate deploy
   ```

   Або для швидкого прототипу без історії міграцій:

   ```bash
   npm run db:push
   ```

4. Встановіть залежності та запустіть dev:

   ```bash
   npm install
   npm run dev
   ```

## Деплой на Vercel

1. Підключіть репозиторій до Vercel.
2. Додайте змінні в **Settings → Environment Variables**:
   - `DATABASE_URL` — рядок підключення до PostgreSQL (наприклад [Neon](https://neon.tech) або Vercel Postgres).
   - `OPENAI_API_KEY`.
3. Команда збірки за замовчуванням: `npm run build` (у ній уже є `prisma generate`).
4. Після першого деплою виконайте міграції на продакшен-БД:

   ```bash
   DATABASE_URL="postgresql://..." npx prisma migrate deploy
   ```

   Це можна запускати з локальної машини проти хмарної БД або з CI.

## Стек

- Next.js 16, React 19, Tailwind CSS 4, Framer Motion, Lucide.
- Prisma 7 + драйвер PostgreSQL (`pg` + `@prisma/adapter-pg`).
- Vercel AI SDK + OpenAI (`gpt-4o-mini`) для парсингу та підказок.
