import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { followTheme, themeScript } from '@/lib/theme';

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
    };
  });

  return {
    setDark: (isNowDark: boolean) => {
      device.matches = isNowDark;
      device.change();
    },
  };
};

beforeEach(() => {
  const meta = document.createElement('meta');
  meta.name = 'theme-color';
  meta.content = '#ffffff';
  document.head.append(meta);
});

afterEach(() => {
  document.head.replaceChildren();
  root.className = '';
  root.removeAttribute('style');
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

      followTheme();

      expectTheme(theme);
    },
  );

  it('should follow the device when the choice cannot be read', () => {
    setUpDevice(true);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('The storage is blocked');
    });

    followTheme();

    expectTheme('dark');
  });

  it('should change with the device while following it', () => {
    const device = setUpDevice(false);

    followTheme();
    device.setDark(true);
    expectTheme('dark');

    device.setDark(false);
    expectTheme('light');
  });

  it('should not change with the device once the reader has chosen', () => {
    const device = setUpDevice(false);
    localStorage.setItem('theme', 'light');

    followTheme();
    device.setDark(true);

    expectTheme('light');
  });

  it('should not let colours fade while the theme changes', () => {
    vi.useFakeTimers();
    const device = setUpDevice(false);
    followTheme();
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

describe('themeScript', () => {
  // It runs in the page as text, away from everything the module imports or defines
  it('should do what followTheme does, on its own', () => {
    const device = setUpDevice(true);

    new Function(themeScript)();
    expectTheme('dark');

    device.setDark(false);
    expectTheme('light');
  });
});
