import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  chooseTheme,
  followTheme,
  getThemeChoice,
  subscribeToTheme,
  themeScript,
} from '@/lib/theme';

const root = document.documentElement;

const getThemeColour = () =>
  document.querySelector('meta[name="theme-color"]')!.getAttribute('content');

const expectTheme = (theme: 'light' | 'dark') => {
  expect(root.classList.contains('dark')).toBe(theme === 'dark');
  expect(root.style.colorScheme).toBe(theme);
  expect(getThemeColour()).toBe(theme === 'dark' ? '#0a0a0a' : '#ffffff');
};

// jsdom has no matchMedia, so the tests play the device's setting
const setUpDevice = (isDark: boolean) => {
  const device = { matches: isDark, change: () => {} };

  vi.stubGlobal('matchMedia', (query: string) => {
    expect(query).toBe('(prefers-color-scheme: dark)');
    return {
      get matches() {
        return device.matches;
      },
      addEventListener: (_type: 'change', listener: () => void) => {
        device.change = listener;
      },
      removeEventListener: () => {
        device.change = () => {};
      },
    };
  });

  return {
    setDark: (isNowDark: boolean) => {
      device.matches = isNowDark;
      device.change();
    },
  };
};

// Every test stops following, so that its listeners cannot act in the next test
const stops: (() => void)[] = [];
const follow = (start = followTheme) => {
  stops.push(start());
};

beforeEach(() => {
  const meta = document.createElement('meta');
  meta.name = 'theme-color';
  meta.content = '#ffffff';
  document.head.append(meta);
});

afterEach(() => {
  stops.splice(0).forEach((stop) => stop());
  document.head.replaceChildren();
  root.className = '';
  root.removeAttribute('style');
  root.removeAttribute('data-theme');
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('followTheme', () => {
  it.each([
    [null, false, 'light'],
    [null, true, 'dark'],
    ['system', false, 'light'],
    ['system', true, 'dark'],
    ['light', false, 'light'],
    ['light', true, 'light'],
    ['dark', false, 'dark'],
    ['dark', true, 'dark'],
    ['nonsense', false, 'light'],
    ['nonsense', true, 'dark'],
  ] as const)(
    'should, with %o saved and a dark device %o, be %s',
    (choice, isDeviceDark, theme) => {
      setUpDevice(isDeviceDark);
      if (choice) {
        localStorage.setItem('theme', choice);
      }

      follow();

      expectTheme(theme);
    },
  );

  it('should follow the device when the choice cannot be read', () => {
    setUpDevice(true);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('The storage is blocked');
    });

    follow();

    expectTheme('dark');
  });

  it('should change with the device while following it', () => {
    const device = setUpDevice(false);

    follow();
    device.setDark(true);
    expectTheme('dark');

    device.setDark(false);
    expectTheme('light');
  });

  it('should not change with the device once the reader has chosen', () => {
    const device = setUpDevice(false);
    localStorage.setItem('theme', 'light');

    follow();
    device.setDark(true);

    expectTheme('light');
  });

  it('should not let colours fade while the theme changes', () => {
    vi.useFakeTimers();
    const device = setUpDevice(false);
    follow();
    vi.runAllTimers();
    const getStyles = () =>
      [...document.querySelectorAll('style')].map(
        ({ textContent }) => textContent,
      );

    device.setDark(true);
    expect(getStyles()).toEqual([expect.stringMatching(/transition:\s*none/)]);

    vi.runAllTimers();
    expect(getStyles()).toEqual([]);
  });
});

describe('chooseTheme', () => {
  it.each([
    ['light', true, 'light'],
    ['dark', false, 'dark'],
    ['system', true, 'dark'],
    ['system', false, 'light'],
  ] as const)(
    'should apply and save %s, with a dark device %o',
    (choice, isDeviceDark, theme) => {
      setUpDevice(isDeviceDark);
      localStorage.setItem('theme', choice === 'system' ? 'light' : 'system');
      follow();

      chooseTheme(choice);

      expectTheme(theme);
      expect(localStorage.getItem('theme')).toBe(choice);
      expect(getThemeChoice()).toBe(choice);
    },
  );

  it('should apply a choice that cannot be saved, until the page closes', () => {
    setUpDevice(false);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('The storage is blocked');
    });
    follow();

    chooseTheme('dark');

    expectTheme('dark');
    expect(getThemeChoice()).toBe('dark');
  });

  it('should follow the device again once the reader chooses the system', () => {
    const device = setUpDevice(false);
    follow();
    chooseTheme('light');
    chooseTheme('system');

    device.setDark(true);

    expectTheme('dark');
  });
});

describe('getThemeChoice', () => {
  it.each([
    [null, 'system'],
    ['light', 'light'],
    ['dark', 'dark'],
    ['system', 'system'],
    ['nonsense', 'system'],
  ] as const)('should, with %o saved, be %s', (saved, choice) => {
    setUpDevice(false);
    if (saved) {
      localStorage.setItem('theme', saved);
    }
    follow();

    expect(getThemeChoice()).toBe(choice);
  });
});

describe('another tab', () => {
  it('should be followed when it saves a choice', () => {
    setUpDevice(false);
    follow();

    // What another tab of the site does, as this tab sees it
    localStorage.setItem('theme', 'dark');
    window.dispatchEvent(new StorageEvent('storage', { key: 'theme' }));

    expectTheme('dark');
    expect(getThemeChoice()).toBe('dark');
  });

  it('should be ignored when it saves something else', () => {
    setUpDevice(false);
    follow();

    localStorage.setItem('theme', 'dark');
    window.dispatchEvent(new StorageEvent('storage', { key: 'other' }));

    expectTheme('light');
  });
});

describe('subscribeToTheme', () => {
  it('should tell of every change, until unsubscribed', () => {
    const device = setUpDevice(false);
    follow();
    const onChange = vi.fn();
    const unsubscribe = subscribeToTheme(onChange);

    chooseTheme('system');
    device.setDark(true);
    expect(onChange).toHaveBeenCalledTimes(2);

    unsubscribe();
    chooseTheme('dark');
    expect(onChange).toHaveBeenCalledTimes(2);
  });
});

describe('themeScript', () => {
  // It runs in the page as text, away from everything the module imports or defines
  it('should do what followTheme does, on its own', () => {
    const device = setUpDevice(true);

    follow(new Function(`return ${themeScript}`) as () => () => void);
    expectTheme('dark');

    device.setDark(false);
    expectTheme('light');
  });
});
