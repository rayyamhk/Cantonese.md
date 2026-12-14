// Hong Kong calendar days and daily schedule lookups shared by 粵拼Ladder and
// 粵拼Wordle. A day is written as 2026-12-11, and begins and ends at midnight
// in Hong Kong (UTC+8, no summer time).

const DAY = 24 * 60 * 60 * 1000;
// Hong Kong has no summer time
const HONG_KONG_OFFSET = 8 * 60 * 60 * 1000;

// The day in Hong Kong at a time from Date.now
export const getDay = (time: number) =>
  new Date(time + HONG_KONG_OFFSET).toISOString().slice(0, 10);

// When a day ends and the next begins
export const getDayEnd = (day: string) =>
  Date.parse(day) - HONG_KONG_OFFSET + DAY;

export const addDays = (day: string, count: number) =>
  new Date(Date.parse(day) + count * DAY).toISOString().slice(0, 10);

export const isDay = (text: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(text) &&
  !Number.isNaN(Date.parse(text)) &&
  addDays(text, 0) === text;

export const countDays = (from: string, to: string) =>
  (Date.parse(to) - Date.parse(from)) / DAY;

const getYear = (day: string) => Number(day.slice(0, 4));

// The number of the day's puzzle, which is 1 each 1 January
export const getDayNumber = (day: string) =>
  countDays(`${day.slice(0, 4)}-01-01`, day) + 1;

// The entry scheduled for a day. Past the end of the schedule, where nobody
// refreshed it in time, a day takes that of the same date in the latest
// earlier year that has it. A 29 February that none has takes the first entry
// of all, as 28 February or 1 March would show twice in a row.
export const getScheduledEntry = <T>(
  schedule: Record<string, T>,
  day: string,
): T | undefined => {
  const first = Object.keys(schedule).sort()[0];
  if (first === undefined) {
    return undefined;
  }
  const date = day.slice(4); // Such as -12-11
  let scheduled = first;
  for (let year = getYear(day); year >= getYear(first); year--) {
    if (Object.hasOwn(schedule, `${year}${date}`)) {
      scheduled = `${year}${date}`;
      break;
    }
  }
  return schedule[scheduled];
};

// The day to open with: today or, in pnpm dev only, the one in ?date=
export const getFirstDay = (
  search = location.search,
  now = Date.now(),
  isDev = process.env.NODE_ENV === 'development',
) => {
  if (isDev) {
    const day = new URLSearchParams(search).get('date');
    if (day && isDay(day)) {
      return day;
    }
  }
  return getDay(now);
};

// Such as 第 345 題・2026年12月11日
export const describeDate = (day: string) => {
  const [year, month, date] = day.split('-').map(Number);
  return `第 ${getDayNumber(day)} 題・${year}年${month}月${date}日`;
};

// How long until the next puzzle. A second under way counts as whole, so that
// it never reads 00:00:00.
export const describeCountdown = (time: number) => {
  const seconds = Math.ceil(time / 1000);
  const left = [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
  return `下一條題目會喺${left}後出現`;
};
