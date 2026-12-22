import {
  type ComponentType,
  type ReactNode,
  type Ref,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { LoadFailure } from '@/components/LoadFailure';
import { Section } from '@/components/Section';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { Typography } from '@/components/ui/Typography';
import { Status } from '@/features/games/components/Status';
import { useFocusRequest } from '@/features/games/hooks/useFocusRequest';
import {
  clearGame,
  type DailyGameRules,
  isKeptAlike,
  restoreGame,
  saveGame,
  watchOtherTabs,
} from '@/features/games/lib/dailyGame';
import { getDay, getFirstDay } from '@/features/games/lib/dailySchedule';
import type { SyllableDictionary } from '@/features/jyutping/lib/syllables';
import { dataAddresses } from '@/lib/addresses';
import { useDataFile } from '@/lib/dataFile';
import { DevBar } from './DevBar';
import { NextDay } from './NextDay';
import { ShareButton } from './ShareButton';

// What a move on a game's board leads to
export type DailyGameMove<BoardState, Target> = {
  board: BoardState;
  // For a screen reader to say. An empty one clears what it said, so that the
  // same words twice are heard twice, and one left out lets it stand.
  announcement?: string;
  focus?: Target; // Stays where it is if left out
};

// What this module gives a game's board
export type DailyGameBoardProps<Prepared, BoardState, Action, Target> = {
  board: BoardState; // As the last move left it
  prepared: Prepared;
  act: (action: Action) => void; // Plays what the reader did
  // Takes, with useImperativeHandle, where on the board each place is that a
  // move sends the focus to
  focusRef: Ref<(target: Target) => HTMLElement | null>;
  wasOver: boolean; // As the board opened, so not by a move on it
  startedAt: number; // When the board opened, as from Date.now
  // Sharing and the countdown to the next day, for the board to show once the
  // game is over, and nothing before
  end: ReactNode;
  devBar: ReactNode; // In pnpm dev only, under the board
};

// Only for a board that still plays its own moves, and tells of them through
// act, until Jyutdle's are played here too
export type OwnMovesBoardProps<Game> = {
  firstGame: Game; // As it starts or, from an earlier visit, as kept
  isFocused: boolean; // Whether the board takes the focus as it shows
  onAnnounce: (announcement: string) => void; // For a screen reader to say
};

// One daily game: its rules, its moves, and what the page says and shows of it.
// BoardState is the game with what is on its board but never kept, such as what
// the reader has typed. Action is what a reader can do, and Target where a move
// can send the focus.
export type DailyGameDefinition<
  Game extends { day: string },
  Prepared,
  Schedule,
  BoardState,
  Action,
  Target,
> = DailyGameRules<Game, Prepared, Schedule> & {
  startBoard: (game: Game) => BoardState;
  gameOf: (board: BoardState) => Game;
  // Where the focus goes as the board opens, if the reader asked for it
  firstFocus: (game: Game) => Target;
  // Pure. The time is how long the board has been open, in milliseconds.
  play: (
    board: BoardState,
    action: Action,
    context: { prepared: Prepared; time: number },
  ) => DailyGameMove<BoardState, Target>;
  describe: (game: Game) => string; // Above the board, such as its date
  announceNewDay: (game: Game) => string; // As 即刻玩 opens it
  announceReplay?: (game: Game) => string; // As 重玩 opens it again
  shareText: (game: Game, prepared: Prepared) => string; // Once it is over
  nextDayMessage: string; // Once the next day's game is out
  missingMessage: string; // Where the schedule has no game for the day
  devHint?: (game: Game, prepared: Prepared) => string | undefined;
  Board: ComponentType<
    DailyGameBoardProps<Prepared, BoardState, Action, Target> &
      OwnMovesBoardProps<Game>
  >;
};

type DailyGameProps<
  Game extends { day: string },
  Prepared,
  Schedule,
  BoardState,
  Action,
  Target,
> = {
  game: DailyGameDefinition<
    Game,
    Prepared,
    Schedule,
    BoardState,
    Action,
    Target
  >;
};

// A daily game, the same for everyone that day: loads the syllable dictionary
// and the game's schedule, opens the day's game, plays its moves, keeps it as
// the game says, and leads on to sharing, the next day and, in pnpm dev,
// replaying it. The data arrives in the browser, so the page's HTML only holds
// a placeholder.
export const DailyGame = <
  Game extends { day: string },
  Prepared,
  Schedule,
  BoardState,
  Action,
  Target,
>({
  game,
}: DailyGameProps<Game, Prepared, Schedule, BoardState, Action, Target>) => {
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

type DailyGameDayProps<
  Game extends { day: string },
  Prepared,
  Schedule,
  BoardState,
  Action,
  Target,
> = {
  game: DailyGameDefinition<
    Game,
    Prepared,
    Schedule,
    BoardState,
    Action,
    Target
  >;
  prepared: Prepared;
  schedule: Schedule;
};

// The day's game. It stays past midnight, so that nobody loses one under way,
// until the reader asks for the new day's. Made only in the browser, once the
// data has loaded, as the page's HTML cannot know the day.
const DailyGameDay = <
  Game extends { day: string },
  Prepared,
  Schedule,
  BoardState,
  Action,
  Target,
>({
  game,
  prepared,
  schedule,
}: DailyGameDayProps<Game, Prepared, Schedule, BoardState, Action, Target>) => {
  const openDay = (day: string) => {
    const fresh = game.open(schedule, day, prepared);
    // One kept on an earlier visit goes on as it was left
    return fresh && (restoreGame(game, fresh, prepared) ?? fresh);
  };
  const [opened, setOpened] = useState(() => openDay(getFirstDay()));
  // How often the day's game was opened again, by a replay or from another
  // tab, so that each time takes a new board
  const [run, setRun] = useState(0);
  // Not as the page opens: only 即刻玩 or 重玩 moves the focus onto the board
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

  return (
    <div className="relative flex flex-col gap-4">
      <Typography variant="lead" className="text-center">
        {game.describe(opened)}
      </Typography>
      <DailyGamePlay
        key={`${opened.day}:${run}`}
        game={game}
        prepared={prepared}
        firstGame={opened}
        isFocused={isFocused}
        onAnnounce={setAnnouncement}
        onNewDay={startNewDay}
        onReplay={replay}
      />
      <Status>{announcement}</Status>
    </div>
  );
};

type DailyGamePlayProps<
  Game extends { day: string },
  Prepared,
  Schedule,
  BoardState,
  Action,
  Target,
> = {
  game: DailyGameDefinition<
    Game,
    Prepared,
    Schedule,
    BoardState,
    Action,
    Target
  >;
  prepared: Prepared;
  firstGame: Game; // As it starts or, from an earlier visit, as kept
  isFocused: boolean; // Whether the board takes the focus as it opens
  onAnnounce: (announcement: string) => void; // For a screen reader to say
  onNewDay: () => void;
  onReplay: () => void;
};

// The game under way on one board: plays what the reader does by the game's
// rules, and does what each move says. Opening a game again takes a new one, so
// that nothing of the last board stays.
const DailyGamePlay = <
  Game extends { day: string },
  Prepared,
  Schedule,
  BoardState,
  Action,
  Target,
>({
  game,
  prepared,
  firstGame,
  isFocused,
  onAnnounce,
  onNewDay,
  onReplay,
}: DailyGamePlayProps<
  Game,
  Prepared,
  Schedule,
  BoardState,
  Action,
  Target
>) => {
  const [board, setBoard] = useState(() => game.startBoard(firstGame));
  // The board as the last move left it, even before it shows, so that two
  // moves at once both count
  const latest = useRef(board);
  const [startedAt] = useState(() => Date.now());
  const focusRef = useRef<(target: Target) => HTMLElement | null>(null);
  const requestFocus = useFocusRequest<Target>(
    isFocused ? game.firstFocus(firstGame) : null,
    (target) => focusRef.current?.(target)?.focus(),
  );

  const act = (action: Action) => {
    const before = game.gameOf(latest.current);
    const time = Date.now() - startedAt;
    const move = game.play(latest.current, action, { prepared, time });
    latest.current = move.board;
    setBoard(move.board);
    const after = game.gameOf(move.board);
    if (!isKeptAlike(game, before, after)) {
      saveGame(game, after);
    }
    if (move.announcement !== undefined) {
      onAnnounce(move.announcement);
    }
    if (move.focus !== undefined) {
      requestFocus(move.focus);
    }
  };

  const current = game.gameOf(board);
  const { Board } = game;
  return (
    <Board
      board={board}
      prepared={prepared}
      act={act}
      focusRef={focusRef}
      wasOver={game.isOver(firstGame)}
      startedAt={startedAt}
      firstGame={firstGame}
      isFocused={isFocused}
      onAnnounce={onAnnounce}
      end={
        game.isOver(current) && (
          <>
            <ShareButton
              text={game.shareText(current, prepared)}
              onAnnounce={onAnnounce}
            />
            <NextDay
              day={current.day}
              readyMessage={game.nextDayMessage}
              onNewDay={onNewDay}
            />
          </>
        )
      }
      devBar={
        // Only in pnpm dev: the build leaves it out
        process.env.NODE_ENV === 'development' && (
          <DevBar
            hint={game.devHint?.(current, prepared)}
            onReplay={onReplay}
          />
        )
      }
    />
  );
};
