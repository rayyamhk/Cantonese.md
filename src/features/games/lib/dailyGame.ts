// What a daily game keeps in the reader's browser, and only there: its day's
// game, and whether the reader has seen its instructions. A game says how to
// open, write and read back its own game; this module decides where each is
// kept, and that a game kept for another day counts as none. Anything kept that
// cannot be read, such as what an older version of a game kept, counts as none
// too: the day's game starts over, and nothing has to be carried over.

import type { SyllableDictionary } from '@/features/jyutping/lib/syllables';
import { createKeptValue } from '@/lib/keptValue';

// What a game keeps of itself, besides its day. It must survive JSON.
export type KeptGame = Record<string, unknown>;

// The rules a daily game hands to this module. Game is one day's game as the
// page opens and keeps it, and Prepared what the game makes of the syllable dictionary.
export type DailyGameRules<Game extends { day: string }, Prepared, Schedule> = {
  // Names its keys in the browser, such as jyutping-ladder
  id: string;
  // Whether it keeps every move, so that a reload goes on where the reader
  // was, or only a game that is over, so that a reload before the end starts
  // over
  saves: 'everyMove' | 'onceOver';
  scheduleAddress: string; // Of its schedule, in public/api/
  prepare: (syllables: SyllableDictionary) => Prepared;
  // A day's game as it starts, or none where the schedule has no game for it
  open: (
    schedule: Schedule,
    day: string,
    prepared: Prepared,
  ) => Game | undefined;
  isOver: (game: Game) => boolean;
  serialize: (game: Game) => KeptGame;
  // The game kept for the day, from the one that starts it, or none where what
  // is kept no longer fits, such as after the day's game was replaced
  restore: (
    kept: KeptGame,
    fresh: Game,
    prepared: Prepared,
  ) => Game | undefined;
};

type KeyedRules = Pick<
  DailyGameRules<{ day: string }, unknown, unknown>,
  'id' | 'saves'
>;

// The only place that names what a daily game keeps. Its day's game is under
// :daily where it keeps every move, and :finished where it keeps only one that
// is over.
export const getKeys = ({ id, saves }: KeyedRules) => ({
  game: `${id}:${saves === 'everyMove' ? 'daily' : 'finished'}`,
  instructionsSeen: `${id}:instructions-seen`,
});

const keepGame = (rules: KeyedRules) => createKeptValue(getKeys(rules).game);

const readKept = (rules: KeyedRules) => {
  try {
    const parsed: unknown = JSON.parse(keepGame(rules).read() ?? 'null');
    return typeof parsed === 'object' && parsed !== null
      ? (parsed as KeptGame)
      : undefined;
  } catch {
    return undefined; // Not JSON
  }
};

// Keeps the game where the rules say to keep it now, replacing the last,
// unless that is of a later day: a tab left open on the day before, as it goes
// on past midnight, must not write over the new day's game. Days are written
// as 2026-12-16, so they sort as text.
export const saveGame = <Game extends { day: string }, Prepared, Schedule>(
  rules: DailyGameRules<Game, Prepared, Schedule>,
  game: Game,
) => {
  if (rules.saves === 'onceOver' && !rules.isOver(game)) {
    return;
  }
  const { day } = readKept(rules) ?? {};
  if (typeof day === 'string' && day > game.day) {
    return;
  }
  keepGame(rules).write(
    JSON.stringify({ day: game.day, ...rules.serialize(game) }),
  );
};

// Whether two games would be kept as the same, as where a move changed only
// what is on the board
export const isKeptAlike = <Game>(
  { serialize }: { serialize: (game: Game) => KeptGame },
  one: Game,
  other: Game,
) => JSON.stringify(serialize(one)) === JSON.stringify(serialize(other));

export const clearGame = (rules: KeyedRules) => {
  keepGame(rules).remove();
};

// Calls back as another tab of the site keeps or clears a game of the rules,
// but not as this one does
export const watchOtherTabs = (rules: KeyedRules, onChange: () => void) => {
  const { game: key } = getKeys(rules);
  const onStorage = (event: StorageEvent) => {
    if (event.key === key) {
      onChange();
    }
  };
  addEventListener('storage', onStorage);
  return () => removeEventListener('storage', onStorage);
};

// The day's game as kept, from the one that starts it, or none
export const restoreGame = <Game extends { day: string }, Prepared, Schedule>(
  rules: DailyGameRules<Game, Prepared, Schedule>,
  fresh: Game,
  prepared: Prepared,
): Game | undefined => {
  const { day, ...kept } = readKept(rules) ?? {};
  return day === fresh.day ? rules.restore(kept, fresh, prepared) : undefined;
};
