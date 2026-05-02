/**
 * Резервний парсинг дедлайну з українського тексту, якщо модель не повернула ISO.
 * Часова зона: Europe/Kyiv (EET, UTC+2).
 */
const KYIV_OFFSET = "+02:00";

const MONTHS: Record<string, number> = {
  січня: 1,
  лютого: 2,
  березня: 3,
  квітня: 4,
  травня: 5,
  червня: 6,
  липня: 7,
  серпня: 8,
  вересня: 9,
  жовтня: 10,
  листопада: 11,
  грудня: 12,
};

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function atKyivLocal(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): Date {
  const iso = `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}:00${KYIV_OFFSET}`;
  return new Date(iso);
}

function kyivYmd(d: Date): { y: number; m: number; d: number } {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Kyiv",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = fmt.formatToParts(d).reduce<Record<string, string>>((acc, p) => {
    if (p.type !== "literal") acc[p.type] = p.value;
    return acc;
  }, {});
  return {
    y: Number(parts.year),
    m: Number(parts.month),
    d: Number(parts.day),
  };
}

function nowInKyiv(): { y: number; m: number; d: number } {
  return kyivYmd(new Date());
}

/** «сьогодні», «завтра», «післязавтра» + опційний час */
function tryRelativeDay(text: string): Date | null {
  const t = text.toLowerCase();
  let addDays: number | null = null;
  // \b у JS не розуміє кирилицю — перевіряємо слово в контексті пробілу/кінця рядка
  if (/(^|\s)сьогодні($|[\s,.;:!?…])/u.test(t)) addDays = 0;
  else if (/(^|\s)завтра($|[\s,.;:!?…])/u.test(t)) addDays = 1;
  else if (/(^|\s)післязавтра($|[\s,.;:!?…])/u.test(t)) addDays = 2;
  else return null;

  const th = text.match(/(\d{1,2}):(\d{2})/);
  const hour = th ? parseInt(th[1], 10) : 18;
  const minute = th ? parseInt(th[2], 10) : 0;

  const base = new Date();
  const shifted =
    addDays === 0
      ? base
      : new Date(base.getTime() + addDays * 86400000);
  const { y, m, d } = kyivYmd(shifted);
  return atKyivLocal(y, m, d, hour, minute);
}

/** «у понеділок», «на суботу», «в понеділок» — найближча дата з таким днем тижня (Київ) */
function tryWeekdayPhrase(text: string): Date | null {
  const lower = text.toLowerCase();
  const phrases: [RegExp, number][] = [
    [/(?:до|не\s+пізніше\s+ніж)\s+п['ʼ]ятниц/u, 5],
    [/(?:у|на|в)\s+понеділок/u, 1],
    [/(?:у|на|в)\s+вівторок/u, 2],
    [/(?:у|на|в)\s+серед[ау]/u, 3],
    [/(?:у|на|в)\s+четвер/u, 4],
    [/(?:у|на|в)\s+п['ʼ]ятниц[юа]/u, 5],
    [/(?:у|на|в)\s+субот[уа]/u, 6],
    [/(?:у|на|в)\s+неділю/u, 0],
    [/(?:у|на|в)\s+неділя/u, 0],
  ];

  let target: number | null = null;
  for (const [re, num] of phrases) {
    if (re.test(lower)) {
      target = num;
      break;
    }
  }
  if (target === null) return null;

  const th = text.match(/(\d{1,2}):(\d{2})/);
  const hour = th ? parseInt(th[1], 10) : 18;
  const minute = th ? parseInt(th[2], 10) : 0;

  const enToNum: Record<string, number> = {
    Sunday: 0,
    Monday: 1,
    Tuesday: 2,
    Wednesday: 3,
    Thursday: 4,
    Friday: 5,
    Saturday: 6,
  };

  const start = new Date();
  for (let add = 0; add <= 21; add++) {
    const probe = new Date(start.getTime() + add * 86400000);
    const wdLong = new Intl.DateTimeFormat("en-US", {
      timeZone: "Europe/Kyiv",
      weekday: "long",
    }).format(probe);
    if (enToNum[wdLong] === target) {
      const { y, m, d } = kyivYmd(probe);
      return atKyivLocal(y, m, d, hour, minute);
    }
  }
  return null;
}

/** «3 травня 19:00», «15 травня 2026» */
function tryMonthNameDate(text: string): Date | null {
  const re =
    /(\d{1,2})\s+(січня|лютого|березня|квітня|травня|червня|липня|серпня|вересня|жовтня|листопада|грудня)(?:\s+(\d{4}))?/iu;
  const m = text.match(re);
  if (!m) return null;

  const day = parseInt(m[1], 10);
  const month = MONTHS[m[2].toLowerCase()];
  if (!month || day < 1 || day > 31) return null;

  let year = m[3] ? parseInt(m[3], 10) : nowInKyiv().y;
  const timeMatch = text.match(/(\d{1,2}):(\d{2})/);
  const hour = timeMatch ? parseInt(timeMatch[1], 10) : 18;
  const minute = timeMatch ? parseInt(timeMatch[2], 10) : 0;

  let candidate = atKyivLocal(year, month, day, hour, minute);
  if (!m[3] && candidate.getTime() < Date.now() - 12 * 3600000) {
    year += 1;
    candidate = atKyivLocal(year, month, day, hour, minute);
  }
  return candidate;
}

/** DD.MM.YYYY або DD/MM/YYYY + час */
function tryNumericDate(text: string): Date | null {
  const re = /\b(\d{1,2})[./](\d{1,2})(?:[./](\d{2,4}))?\b/;
  const m = text.match(re);
  if (!m) return null;
  const d = parseInt(m[1], 10);
  const mo = parseInt(m[2], 10);
  let y: number;
  if (m[3]) {
    y = parseInt(m[3], 10);
    if (m[3].length === 2) {
      y = y >= 70 ? 1900 + y : 2000 + y;
    }
  } else {
    y = nowInKyiv().y;
  }
  const th = text.match(/(\d{1,2}):(\d{2})/);
  const hour = th ? parseInt(th[1], 10) : 18;
  const minute = th ? parseInt(th[2], 10) : 0;
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;

  let candidate = atKyivLocal(y, mo, d, hour, minute);
  if (!m[3] && candidate.getTime() < Date.now() - 12 * 3600000) {
    candidate = atKyivLocal(y + 1, mo, d, hour, minute);
  }
  return candidate;
}

/**
 * Спробувати витягнути дедлайн евристикою (без LLM).
 */
export function tryHeuristicUkrainianDeadline(text: string): Date | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  return (
    tryMonthNameDate(trimmed) ??
    tryNumericDate(trimmed) ??
    tryRelativeDay(trimmed) ??
    tryWeekdayPhrase(trimmed)
  );
}
