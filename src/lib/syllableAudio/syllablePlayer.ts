import { isRecorded } from './recorded';

// What says the syllables: clips in the site, and in tests a voice that keeps
// what it was asked to say
export type Voice = {
  // Gets ready to say these recorded syllables in turn, at a rate (1 as read)
  prepare: (syllables: readonly string[], rate: number) => Utterance;
};

export type Utterance = {
  // Says the syllable at an index of those prepared, and calls back once it
  // is said, or once it cannot be
  say: (index: number, onEnd: () => void, onFail: () => void) => void;
  // Cuts short what is being said, and calls back no more
  stop: () => void;
};

// How syllables follow each other
export type Pace =
  // Each on its own, with a pause between them
  | 'character'
  // Faster and with no pause, for whole idioms and converted sentences
  | 'sentence';

const PACES: Record<Pace, { pauseMs: number; rate: number }> = {
  character: { pauseMs: 100, rate: 1 },
  sentence: { pauseMs: 0, rate: 1.25 },
};

// In place of a syllable that isn't recorded, about as long as one, so that the
// reader hears that one is missing
const MISSING_PAUSE_MS = 400;

// What is playing: who started it, and the syllable it is at, with its id
export type Playback = {
  owner: object;
  index: number;
  id: string | undefined;
};

export type PlayOptions = {
  pace?: Pace;
  // Of each syllable, such as the tile that shows it
  ids?: readonly string[];
};

// Plays the syllables of a phrase one after another, one phrase at a time, so
// that playing one stops whatever else was playing. A syllable that isn't
// recorded is a pause, and one that cannot be said ends the phrase quietly.
export const createSyllablePlayer = (firstVoice: Voice) => {
  let voice = firstVoice;
  let current: Playback | null = null;
  let stopCurrent: (() => void) | undefined;
  const listeners = new Set<() => void>();

  const show = (playback: Playback | null) => {
    current = playback;
    listeners.forEach((listener) => listener());
  };

  const play = (
    owner: object,
    syllables: readonly string[],
    { pace = 'character', ids }: PlayOptions = {},
  ) => {
    stopCurrent?.();
    if (!syllables.some(isRecorded)) {
      return;
    }

    const { pauseMs, rate } = PACES[pace];
    const recorded = syllables.filter(isRecorded);
    const utterance = voice.prepare(recorded, rate);
    let timer: ReturnType<typeof setTimeout> | undefined;
    let isOver = false;

    const end = () => {
      if (isOver) {
        return;
      }
      isOver = true;
      clearTimeout(timer);
      utterance.stop();
      stopCurrent = undefined;
      show(null);
    };
    stopCurrent = end;

    // A syllable's index in the phrase, and among those recorded
    const sayFrom = (index: number, recordedIndex: number) => {
      if (isOver) {
        return;
      }
      if (index >= syllables.length) {
        end();
        return;
      }
      show({ owner, index, id: ids?.[index] });
      if (!isRecorded(syllables[index]!)) {
        timer = setTimeout(
          () => sayFrom(index + 1, recordedIndex),
          MISSING_PAUSE_MS,
        );
        return;
      }
      utterance.say(
        recordedIndex,
        () => {
          if (isOver) {
            return;
          }
          if (index + 1 >= syllables.length) {
            end();
          } else if (pauseMs === 0) {
            sayFrom(index + 1, recordedIndex + 1);
          } else {
            timer = setTimeout(
              () => sayFrom(index + 1, recordedIndex + 1),
              pauseMs,
            );
          }
        },
        end,
      );
    };

    sayFrom(0, 0);
  };

  return {
    play,
    // Stops what is playing, or only what this owner started
    stop: (owner?: object) => {
      if (owner === undefined || current?.owner === owner) {
        stopCurrent?.();
      }
    },
    getCurrent: () => current,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    // Stops what is playing, and says what plays next with another voice
    setVoice: (next: Voice) => {
      stopCurrent?.();
      voice = next;
    },
  };
};

export type SyllablePlayer = ReturnType<typeof createSyllablePlayer>;
