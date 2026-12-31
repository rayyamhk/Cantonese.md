// When a daily game logs that it started and ended, the same for each. A game
// only says what to log of its own. What once a day means, and whether anything
// is sent at all, is up to lib/tally.

import { tally, type TallyEvent, tallyOncePerDay } from '@/lib/tally';
import { type DailyGameRules, isKeptAlike } from './dailyGame';

type StartedEvent = Extract<TallyEvent, { event: `${string}-started` }>;
type EndedEvent = Extract<TallyEvent, { event: `${string}-ended` }>;

// Whether the reader is new is added here, as only lib/tally knows it
type WithoutReader<Event extends StartedEvent> = Event extends StartedEvent
  ? { event: Event['event']; fields: Omit<Event['fields'], 'reader'> }
  : never;

// What a game logs, from the game as the move that started or ended it left it
export type DailyGameTally<Game> = {
  started: (game: Game) => WithoutReader<StartedEvent>;
  ended: (game: Game) => EndedEvent;
};

type TalliedRules<Game extends { day: string }> = Pick<
  DailyGameRules<Game, unknown, unknown>,
  'isOver' | 'serialize'
> & { tally?: DailyGameTally<Game> | undefined };

// Logs what a move did, given the game before and after it. The first move that
// changes what would be kept starts the game, so typing and a refused answer
// don't. One move can both start and end it.
export const tallyMove = <Game extends { day: string }>(
  game: TalliedRules<Game>,
  before: Game,
  after: Game,
) => {
  if (!game.tally || isKeptAlike(game, before, after)) {
    return;
  }

  const { event, fields } = game.tally.started(after);
  tallyOncePerDay(
    event,
    (isFirst) => ({ ...fields, reader: isFirst ? 'new' : 'returning' }),
    after.day, // Not today, as a reader may play on past midnight
  );

  if (!game.isOver(before) && game.isOver(after)) {
    const end = game.tally.ended(after);
    tally(end.event, end.fields);
  }
};
