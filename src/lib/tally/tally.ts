// The browser's side of the event log. It alone decides whether to send an
// event, what once a day means, and what it keeps for that. A caller only says
// what happened, and notices nothing where it can't be logged.

import { addresses } from '@/lib/addresses';
import { getDay, isDay } from '@/lib/hongKongDay';
import { createKeptValue } from '@/lib/keptValue';
import { type EventName, isObject, type TallyEvent } from './events';

// Of one event or, where it may be one of several, those of any of them
type FieldsOf<Name extends EventName> = Extract<
  TallyEvent,
  { event: Name }
>['fields'];

const TALLY_ADDRESS = '/api/tally'; // Of functions/api/tally.ts

// Not in pnpm dev, a preview or the browser tests
const isLiveSite = () =>
  location.origin === new URL(addresses.home.canonicalUrl).origin;

// Logs something that happened. It never throws or waits, and tries only once.
export const tally = <Name extends EventName>(
  event: Name,
  fields: FieldsOf<Name>,
) => {
  if (!isLiveSite()) {
    return;
  }
  try {
    fetch(TALLY_ADDRESS, {
      method: 'POST',
      body: JSON.stringify({ event, fields }),
      keepalive: true, // Goes on where the reader leaves the page
    }).catch(() => {});
  } catch {
    // The browser would not even make the request
  }
};

// What is kept of an event, as an object with room for more. A newer version
// of the site may have added to it, so keep what this one doesn't know, and
// never change what a property means.
type Kept = { lastDay?: unknown };

const keepEvent = (event: EventName) => createKeptValue(`tally:event:${event}`);

const readKept = (event: EventName): Kept => {
  try {
    const parsed: unknown = JSON.parse(keepEvent(event).read() ?? 'null');
    return isObject(parsed) ? parsed : {};
  } catch {
    return {}; // Not JSON
  }
};

// The last day of each event that could not be kept, until the page closes
const unkeptDays = new Map<EventName, string>();

// Logs something once per browser and Hong Kong day, today if left out, and
// not for a day before the last one logged. The fields may depend on whether
// this browser has logged the event before. The day only decides what once
// means: a day to have in the log is a field.
export const tallyOncePerDay = <Name extends EventName>(
  event: Name,
  describe: (isFirst: boolean) => FieldsOf<Name>,
  day = getDay(Date.now()),
) => {
  if (!isLiveSite()) {
    return;
  }
  const kept = readKept(event);
  // Days are written as 2027-01-04, so they sort as text
  const lastDay = [kept.lastDay, unkeptDays.get(event)]
    .filter(
      (known): known is string => typeof known === 'string' && isDay(known),
    )
    .sort()
    .at(-1);
  if (lastDay !== undefined && lastDay >= day) {
    return;
  }

  const isKept = keepEvent(event).write(
    JSON.stringify({ ...kept, lastDay: day }),
  );
  if (!isKept) {
    unkeptDays.set(event, day);
  }
  tally(event, describe(lastDay === undefined));
};
