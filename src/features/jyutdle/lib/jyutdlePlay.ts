// The rules of a Jyutdle move: given the play and what the reader did, the
// next play and what the board should do about it (say, focus and save).
// Pure, so that the play hook only turns key presses into actions.

import {
  appendKey,
  appendPiece,
  type JyutdleDictionary,
  type JyutdleState,
  submitGuess,
} from './jyutdle';
import { describeGuessAnnouncement } from './jyutdleCues';
import {
  explainJyutdleInputRejection,
  explainJyutdleSubmitRejection,
  JYUTDLE_IME_NUDGE,
} from './jyutdleNudges';
import { pickStarterWord } from './jyutdleStarter';

// Where focus moves when a day starts from 展開新一日 or when a game ends
export type JyutdleFocusTarget = 'board' | 'end';

export type JyutdlePlay = {
  state: JyutdleState;
  draft: string;
  message: string; // Why the last move was refused, shown under the board
  shakeCount: number; // Goes up on each refusal, so the board shakes again
};

export type JyutdleAction =
  | { type: 'key'; key: string } // One letter or tone
  | { type: 'piece'; piece: string } // From the assist keyboard, such as gw
  | { type: 'backspace'; count?: number }
  | { type: 'submit'; assisted: boolean } // Whether 輔助鍵盤 is on
  | { type: 'starter' }
  | { type: 'ime' }; // A key typed with a Chinese input method

export type JyutdleMove = {
  play: JyutdlePlay;
  announcement?: string; // For a screen reader to say; nothing if left out
  focus?: JyutdleFocusTarget; // Stays where it is if left out
  save?: boolean; // Whether play.state should be kept for a reload
};

export const startJyutdlePlay = (state: JyutdleState): JyutdlePlay => ({
  state,
  draft: '',
  message: '',
  shakeCount: 0,
});

const isOver = ({ state }: JyutdlePlay) => state.status !== 'playing';

// A word to start from, offered only before the first guess
export const getJyutdleStarter = (
  play: JyutdlePlay,
  dictionary: JyutdleDictionary,
) =>
  !isOver(play) && play.state.guesses.length === 0
    ? pickStarterWord(play.state.target.syllable, dictionary.shownCharacters)
    : undefined;

// A move that changes the play. Any previous refusal clears, and nothing is
// said unless the move says it: an empty announcement lets the same refusal
// twice be heard twice.
const advance = (
  play: JyutdlePlay,
  changes: Partial<Pick<JyutdlePlay, 'state' | 'draft'>>,
  effects: Omit<JyutdleMove, 'play'> = {},
): JyutdleMove => ({
  play: { ...play, ...changes, message: '' },
  announcement: '',
  ...effects,
});

const refuse = (play: JyutdlePlay, text: string): JyutdleMove =>
  text
    ? {
        play: { ...play, message: text, shakeCount: play.shakeCount + 1 },
        announcement: text,
      }
    : { play };

const submit = (
  play: JyutdlePlay,
  assisted: boolean,
  dictionary: JyutdleDictionary,
): JyutdleMove => {
  const { state, draft } = play;
  const targetLength = state.target.syllable.length;
  const result = submitGuess(state, draft, dictionary, { assisted });
  if (!result.accepted) {
    return refuse(
      play,
      explainJyutdleSubmitRejection(
        result.reason,
        draft,
        targetLength,
        dictionary,
      ),
    );
  }

  const { character, syllable } = state.target;
  const next = result.state;
  const changes = { state: next, draft: '' };
  if (next.status === 'won') {
    return advance(play, changes, {
      announcement: `估中咗！答案係${character} ${syllable}，用咗 ${next.guesses.length} 次。`,
      focus: 'end',
      save: true,
    });
  }
  if (next.status === 'lost') {
    return advance(play, changes, {
      announcement: `今次估唔中。答案係${character} ${syllable}。`,
      focus: 'end',
      save: true,
    });
  }
  return advance(play, changes, {
    announcement: describeGuessAnnouncement(result.guess),
    save: true,
  });
};

export const playJyutdle = (
  play: JyutdlePlay,
  action: JyutdleAction,
  dictionary: JyutdleDictionary,
): JyutdleMove => {
  if (isOver(play)) {
    return { play };
  }
  const { draft } = play;
  const targetLength = play.state.target.syllable.length;
  const letterSlots = targetLength - 1;

  switch (action.type) {
    case 'key': {
      const result = appendKey(draft, action.key, targetLength);
      return result.ok
        ? advance(play, { draft: result.draft })
        : refuse(
            play,
            explainJyutdleInputRejection(
              result.reason,
              action.key,
              draft,
              letterSlots,
            ),
          );
    }
    case 'piece': {
      const result = appendPiece(draft, action.piece, targetLength);
      return result.ok
        ? advance(play, { draft: result.draft })
        : refuse(
            play,
            explainJyutdleInputRejection(
              result.reason,
              result.key,
              draft,
              letterSlots,
            ),
          );
    }
    case 'backspace': {
      const count = action.count ?? 1;
      if (draft.length === 0 || count <= 0) {
        return { play };
      }
      return advance(play, {
        draft: draft.slice(0, Math.max(0, draft.length - count)),
      });
    }
    case 'submit':
      return submit(play, action.assisted, dictionary);
    case 'starter': {
      const starter = getJyutdleStarter(play, dictionary);
      if (!starter) {
        return { play };
      }
      return advance(
        play,
        { draft: starter.syllable },
        {
          announcement: `已填入起手字：${starter.character} ${starter.syllable}，按提交就可以試估。`,
        },
      );
    }
    case 'ime':
      return refuse(play, JYUTDLE_IME_NUDGE);
  }
};
