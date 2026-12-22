import { afterEach, describe, expect, it, vi } from 'vitest';
import type { JyutdleAction } from '@/features/jyutdle/lib/jyutdlePlay';
import { fireEvent, renderHook } from '@/testing/test-utils';
import { useJyutdleKeyPresses } from './useJyutdleKeyPresses';

// The hook on a board of its own, with the focus where each action found it
const setUp = ({ isOver = false, hasRoom = true } = {}) => {
  const board = document.createElement('div');
  board.tabIndex = -1;
  document.body.append(board);
  const focusedOnAct: boolean[] = [];
  const act = vi.fn<(action: JyutdleAction) => void>(() => {
    focusedOnAct.push(document.activeElement === board);
  });
  const hook = renderHook(() =>
    useJyutdleKeyPresses({
      boardRef: { current: board },
      isOver,
      hasRoom,
      act,
    }),
  );
  return { ...hook, board, act, focusedOnAct };
};

const addToPage = (html: string) => {
  document.body.insertAdjacentHTML('beforeend', html);
  return document.querySelector<HTMLElement>('[data-target]')!;
};

// Whether the key was left to do what the browser does with it
const press = (
  key: string,
  init: KeyboardEventInit = {},
  target: Element | Window = window,
) => fireEvent.keyDown(target, { key, ...init });

afterEach(() => {
  document.body.innerHTML = '';
});

describe('useJyutdleKeyPresses', () => {
  it.each<[string, string, JyutdleAction]>([
    ['a letter', 's', { type: 'key', key: 's' }],
    ['a capital, as a small letter', 'S', { type: 'key', key: 's' }],
    ['a digit', '7', { type: 'key', key: '7' }],
    ['any other character', '-', { type: 'key', key: '-' }],
    ['Backspace', 'Backspace', { type: 'backspace' }],
    ['a key of a Chinese input method', 'Process', { type: 'ime' }],
  ])('should focus the board, then play %s', (_, key, action) => {
    const { act, focusedOnAct } = setUp();

    expect(press(key)).toBe(false);
    expect(act).toHaveBeenCalledExactlyOnceWith(action);
    expect(focusedOnAct).toEqual([true]);
  });

  it('should play a key still being composed as one of a Chinese input method', () => {
    const { act } = setUp();

    expect(press('a', { isComposing: true })).toBe(false);
    expect(act).toHaveBeenCalledExactlyOnceWith({ type: 'ime' });
  });

  it('should submit on Enter, and leave the focus where it is', () => {
    const { act, focusedOnAct } = setUp();

    expect(press('Enter')).toBe(false);
    expect(act).toHaveBeenCalledExactlyOnceWith({ type: 'submit' });
    expect(focusedOnAct).toEqual([false]);
  });

  it('should not submit again while Enter is held', () => {
    const { act } = setUp();

    expect(press('Enter', { repeat: true })).toBe(false);
    expect(act).not.toHaveBeenCalled();
  });

  it.each([
    ['a link', '<a href="/" data-target>返去</a>'],
    ['a button', '<button data-target>分享</button>'],
    ['within a button', '<button><span data-target>分享</span></button>'],
    ['a button by role', '<div role="button" data-target></div>'],
    ['a link by role', '<div role="link" data-target></div>'],
    ['a combobox', '<div role="combobox" data-target></div>'],
    ['a menu item', '<div role="menuitem" data-target></div>'],
  ])('should leave Enter to %s, but not a letter', (_, html) => {
    const { act } = setUp();
    const target = addToPage(html);

    expect(press('Enter', {}, target)).toBe(true);
    expect(act).not.toHaveBeenCalled();

    expect(press('s', {}, target)).toBe(false);
    expect(act).toHaveBeenCalledExactlyOnceWith({ type: 'key', key: 's' });
  });

  it.each([
    ['an input', '<input data-target />'],
    ['a textarea', '<textarea data-target></textarea>'],
    ['a select', '<select data-target></select>'],
    ['a dialog', '<div role="dialog"><button data-target></button></div>'],
    ['what can be edited', '<div contenteditable data-target></div>'],
  ])('should ignore every key in %s', (_, html) => {
    const { act, board } = setUp();
    const target = addToPage(html);
    // jsdom leaves this out
    if (target.hasAttribute('contenteditable')) {
      Object.defineProperty(target, 'isContentEditable', { value: true });
    }

    for (const key of ['s', '1', '-', 'Backspace', 'Enter', 'Process']) {
      expect(press(key, {}, target)).toBe(true);
    }
    expect(act).not.toHaveBeenCalled();
    expect(board).not.toHaveFocus();
  });

  it.each(['metaKey', 'ctrlKey', 'altKey'])(
    'should ignore a key pressed with %s held',
    (modifier) => {
      const { act, board } = setUp();

      for (const key of ['a', 'Backspace', 'Enter', 'Process']) {
        expect(press(key, { [modifier]: true })).toBe(true);
      }
      expect(act).not.toHaveBeenCalled();
      expect(board).not.toHaveFocus();
    },
  );

  it('should ignore every key once the game is over', () => {
    const { act, board } = setUp({ isOver: true });

    for (const key of ['s', '1', '-', 'Backspace', 'Enter', 'Process']) {
      expect(press(key)).toBe(true);
    }
    expect(act).not.toHaveBeenCalled();
    expect(board).not.toHaveFocus();
  });

  it('should ignore a space and keys that type nothing', () => {
    const { act, board } = setUp();

    for (const key of [' ', 'Escape', 'Tab', 'ArrowDown', 'Shift']) {
      expect(press(key)).toBe(true);
    }
    expect(act).not.toHaveBeenCalled();
    expect(board).not.toHaveFocus();
  });

  // The rules say why a letter or digit has no room, but nothing of the rest
  it('should play letters and digits alone once the draft is full', () => {
    const { act, board } = setUp({ hasRoom: false });

    expect(press('-')).toBe(true);
    expect(act).not.toHaveBeenCalled();
    expect(board).not.toHaveFocus();

    press('s');
    press('1');
    expect(act.mock.calls).toEqual([
      [{ type: 'key', key: 's' }],
      [{ type: 'key', key: '1' }],
    ]);
  });

  it('should stop listening as the board goes', () => {
    const { act, unmount } = setUp();
    unmount();

    expect(press('s')).toBe(true);
    expect(act).not.toHaveBeenCalled();
  });
});
