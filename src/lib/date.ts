const MONTHS = [
  "января",
  "февраля",
  "марта",
  "апреля",
  "мая",
  "июня",
  "июля",
  "августа",
  "сентября",
  "октября",
  "ноября",
  "декабря",
];

const WEEKDAYS = [
  "воскресенье",
  "понедельник",
  "вторник",
  "среда",
  "четверг",
  "пятница",
  "суббота",
];

const WEEKDAYS_SHORT = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"];

function pad(value: number) {
  return String(value).padStart(2, "0");
}

/** Локальная дата в формате YYYY-MM-DD (без сдвига часового пояса). */
export function toISODate(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function fromISODate(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

export function shiftISODate(iso: string, days: number) {
  const date = fromISODate(iso);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

export function isValidISODate(value: string | undefined | null): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function formatDateHuman(iso: string) {
  const date = fromISODate(iso);
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatDateShort(iso: string) {
  const date = fromISODate(iso);
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

export function weekdayName(iso: string) {
  return WEEKDAYS[fromISODate(iso).getDay()];
}

export function weekdayShort(iso: string) {
  return WEEKDAYS_SHORT[fromISODate(iso).getDay()];
}

/** Понедельник недели, в которую входит дата. */
export function startOfWeek(iso: string) {
  const weekday = (fromISODate(iso).getDay() + 6) % 7;
  return shiftISODate(iso, -weekday);
}

export function relativeDayLabel(iso: string) {
  const today = toISODate();
  if (iso === today) return "Сегодня";
  if (iso === shiftISODate(today, -1)) return "Вчера";
  if (iso === shiftISODate(today, 1)) return "Завтра";
  return null;
}
