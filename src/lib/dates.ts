const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/** Indexed by Date.getDay(), so Sunday comes first here. */
const WEEKDAY_INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export function toDayKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromDayKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function todayKey(): string {
  return toDayKey(new Date());
}

export function addDays(key: string, n: number): string {
  const d = fromDayKey(key);
  d.setDate(d.getDate() + n);
  return toDayKey(d);
}

/** Seven keys from Monday to Sunday of the week containing `key`. */
export function weekOf(key: string): string[] {
  const mondayOffset = (fromDayKey(key).getDay() + 6) % 7;
  const monday = addDays(key, -mondayOffset);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/** Day keys are zero-padded, so string order matches date order. */
export function isFuture(key: string): boolean {
  return key > todayKey();
}

export function dayTitle(key: string): string {
  const today = todayKey();
  if (key === today) return 'Today';
  if (key === addDays(today, -1)) return 'Yesterday';
  const d = fromDayKey(key);
  return `${WEEKDAYS_SHORT[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function weekdayInitial(key: string): string {
  return WEEKDAY_INITIALS[fromDayKey(key).getDay()];
}

export function dayOfMonth(key: string): number {
  return fromDayKey(key).getDate();
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  const hour24 = d.getHours();
  const hour = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const period = hour24 < 12 ? 'am' : 'pm';
  return `${hour}:${pad(d.getMinutes())} ${period}`;
}

export function mealPeriod(iso: string): 'morning' | 'midday' | 'evening' {
  const hour = new Date(iso).getHours();
  if (hour < 11) return 'morning';
  if (hour < 16) return 'midday';
  return 'evening';
}
