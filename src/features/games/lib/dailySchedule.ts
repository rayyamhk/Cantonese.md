// Daily schedule lookups, day numbers and countdowns shared by 粵拼Ladder and
// Jyutdle

import { countDays, getDay, isDay } from '@/lib/hongKongDay';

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
  return `下一題仲有 ${left}`;
};
