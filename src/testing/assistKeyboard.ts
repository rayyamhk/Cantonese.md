import type { UserEvent } from '@testing-library/user-event';
import { ASSIST_KEYBOARD_NAME, assistKeysOf } from './assistKeys';
import { screen, within } from './test-utils';

// The assist keyboard, whatever step it is on
export const getAssistKeyboard = () =>
  screen.getByRole('group', { name: ASSIST_KEYBOARD_NAME });

export const queryAssistKeyboard = () =>
  screen.queryByRole('group', { name: ASSIST_KEYBOARD_NAME });

// Taps a key of the assist keyboard by its name
export const tapAssistKey = (user: UserEvent, name: string | RegExp) =>
  user.click(within(getAssistKeyboard()).getByRole('button', { name }));

// Builds each syllable of a reading, such as mai4 min6, with taps alone
export const tapSyllables = async (user: UserEvent, reading: string) => {
  for (const syllable of reading.split(' ')) {
    for (const name of assistKeysOf(syllable)) {
      await tapAssistKey(user, name);
    }
  }
};
