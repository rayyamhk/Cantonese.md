// Hong Kong calendar days. A day is written as 2026-12-11, and begins and ends
// at midnight in Hong Kong (UTC+8, no summer time).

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
