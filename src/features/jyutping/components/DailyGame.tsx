import {
  type ComponentType,
  type ReactNode,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { LoadFailure } from '@/components/LoadFailure';
import { Section } from '@/components/Section';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { Typography } from '@/components/ui/Typography';
import { Status } from '@/features/games/components/Status';
import {
  clearGame,
  type DailyGameRules,
  restoreGame,
  saveGame,
  watchOtherTabs,
} from '@/features/jyutping/lib/dailyGame';
import { getDay, getFirstDay } from '@/features/jyutping/lib/dailySchedule';
import type { SyllableDictionary } from '@/features/jyutping/lib/syllables';
import { dataAddresses } from '@/lib/addresses';
import { useDataFile } from '@/lib/dataFile';
import { DevBar } from './DevBar';
import { NextDay } from './NextDay';
import { ShareButton } from './ShareButton';

// What this module gives a game's board
export type DailyGameBoardProps<Game, Prepared> = {
  firstGame: Game; // As it starts or, from an earlier visit, as kept
  prepared: Prepared;
  isFocused: boolean; // Whether the board takes the focus as it shows
  onAnnounce: (announcement: string) => void; // For a screen reader to say
  onChange: (game: Game) => void; // After each move
  // Sharing and the countdown to the next day, for the board to show once the
  // game is over, and nothing before
  end: ReactNode;
  devBar: ReactNode; // In pnpm dev only, under the board
};

// One daily game: its rules, and what the page says and shows of it
export type DailyGameDefinition<
  Game extends { day: string },
  Prepared,
  Schedule,
> = DailyGameRules<Game, Prepared, Schedule> & {
  describe: (game: Game) => string; // Above the board, such as its date
  announceNewDay: (game: Game) => string; // As 展開新一日 opens it
  announceReplay?: (game: Game) => string; // As 重玩 opens it again
  shareText: (game: Game, prepared: Prepared) => string; // Once it is over
  nextDayMessage: string; // Once the next day's game is out
  missingMessage: string; // Where the schedule has no game for the day
  devHint?: (game: Game, prepared: Prepared) => string | undefined;
  Board: ComponentType<DailyGameBoardProps<Game, Prepared>>;
};

type DailyGameProps<Game extends { day: string }, Prepared, Schedule> = {
  game: DailyGameDefinition<Game, Prepared, Schedule>;
};

// A daily game, the same for everyone that day: loads the syllable dictionary
// and the game's schedule, opens the day's game, keeps it as the game says, and
// leads on to sharing, the next day and, in pnpm dev, replaying it. The data
// arrives in the browser, so the page's HTML only holds a placeholder.
export const DailyGame = <Game extends { day: string }, Prepared, Schedule>({
  game,
}: DailyGameProps<Game, Prepared, Schedule>) => {
  const loaded = useDataFile<SyllableDictionary>(dataAddresses.syllables);
  const scheduled = useDataFile<Schedule>(game.scheduleAddress);
  const syllables =
    loaded.state.status === 'ready' ? loaded.state.data : undefined;
  const prepared = useMemo(
    () => (syllables ? { value: game.prepare(syllables) } : undefined),
    [game, syllables],
  );
  const failures = [loaded.state, scheduled.state].filter(
    (state) => state.status === 'failed',
  );

  return (
    <Section>
      {prepared && scheduled.state.status === 'ready' ? (
        <DailyGameDay
          game={game}
          prepared={prepared.value}
          schedule={scheduled.state.data}
        />
      ) : failures.length > 0 ? (
        <Card className="mx-auto max-w-md items-center gap-3 px-6 text-center">
          <LoadFailure
            // Each tries again only where it failed
            retry={() => {
              void loaded.retry();
              void scheduled.retry();
            }}
            isRetrying={failures.some((state) => state.isRetrying)}
          />
        </Card>
      ) : (
        <Skeleton className="mx-auto h-96 max-w-md rounded-4xl" />
      )}
    </Section>
  );
};

type DailyGameDayProps<Game extends { day: string }, Prepared, Schedule> = {
  game: DailyGameDefinition<Game, Prepared, Schedule>;
  prepared: Prepared;
  schedule: Schedule;
};

// The day's game. It stays past midnight, so that nobody loses one under way,
// until the reader asks for the new day's. Made only in the browser, once the
// data has loaded, as the page's HTML cannot know the day.
const DailyGameDay = <Game extends { day: string }, Prepared, Schedule>({
  game,
  prepared,
  schedule,
}: DailyGameDayProps<Game, Prepared, Schedule>) => {
  const openDay = (day: string) => {
    const fresh = game.open(schedule, day, prepared);
    // One kept on an earlier visit goes on as it was left
    return fresh && (restoreGame(game, fresh, prepared) ?? fresh);
  };
  const [opened, setOpened] = useState(() => openDay(getFirstDay()));
  // How often the day's game was opened again, by a replay or from another
  // tab, so that each time takes a new board
  const [run, setRun] = useState(0);
  // Not as the page opens: only 展開新一日 or 重玩 moves the focus onto the board
  const [isFocused, setIsFocused] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  const startDay = (day: string, say: ((next: Game) => string) | undefined) => {
    const next = openDay(day);
    setOpened(next);
    setIsFocused(true);
    setAnnouncement(next && say ? say(next) : '');
  };

  const startNewDay = () => startDay(getDay(Date.now()), game.announceNewDay);

  // In pnpm dev only: the day again, from the start
  const replay = () => {
    if (!opened) {
      return;
    }
    clearGame(game);
    setRun((count) => count + 1);
    startDay(opened.day, game.announceReplay);
  };

  // The game as the board last told, until another board opens
  const [changed, setChanged] = useState<{ key: string; game: Game }>();

  // Where a second tab on the same day keeps its game, this one goes on from
  // there, so that neither writes over the other's moves
  const day = opened?.day;
  useEffect(() => {
    if (day === undefined) {
      return;
    }
    return watchOtherTabs(game, () => {
      const fresh = game.open(schedule, day, prepared);
      const kept = fresh && restoreGame(game, fresh, prepared);
      if (kept) {
        setOpened(kept);
        setRun((count) => count + 1);
      }
    });
  }, [day, game, prepared, schedule]);

  if (!opened) {
    return (
      <Card className="mx-auto max-w-md items-center px-6 text-center">
        <Typography>{game.missingMessage}</Typography>
      </Card>
    );
  }

  const boardKey = `${opened.day}:${run}`;
  const current = changed?.key === boardKey ? changed.game : opened;
  const { Board } = game;
  return (
    <div className="relative flex flex-col gap-4">
      <Typography variant="lead" className="text-center">
        {game.describe(opened)}
      </Typography>
      <Board
        key={boardKey}
        firstGame={opened}
        prepared={prepared}
        isFocused={isFocused}
        onAnnounce={setAnnouncement}
        onChange={(next) => {
          setChanged({ key: boardKey, game: next });
          saveGame(game, next);
        }}
        end={
          game.isOver(current) && (
            <>
              <ShareButton
                text={game.shareText(current, prepared)}
                onAnnounce={setAnnouncement}
              />
              <NextDay
                day={current.day}
                readyMessage={game.nextDayMessage}
                onNewDay={startNewDay}
              />
            </>
          )
        }
        devBar={
          // Only in pnpm dev: the build leaves it out
          process.env.NODE_ENV === 'development' && (
            <DevBar
              hint={game.devHint?.(current, prepared)}
              onReplay={replay}
            />
          )
        }
      />
      <Status>{announcement}</Status>
    </div>
  );
};
