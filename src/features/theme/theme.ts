// The only place that decides whether the page is light or dark: the reader's choice
// if they made one, or else the device's setting.
//
// `followTheme` runs in the page before it paints, as the text of `themeScript`. So it
// may use nothing from outside its own body, not even the rest of this module. The
// rest of the page talks to it through events on `window`, using the functions below.

export type ThemeChoice = 'light' | 'dark' | 'system';

// Returns a function that stops following, for tests
export const followTheme = () => {
  const root = document.documentElement;
  const device = matchMedia('(prefers-color-scheme: dark)');

  const readChoice = (): ThemeChoice => {
    try {
      const saved = localStorage.getItem('theme');
      return saved === 'light' || saved === 'dark' ? saved : 'system';
    } catch {
      return 'system'; // Blocked storage, so the device decides
    }
  };

  let choice = readChoice();

  const apply = () => {
    const isDark = choice === 'dark' || (choice === 'system' && device.matches);

    // Colours change at once, rather than fade where an element has a transition
    const noTransitions = document.createElement('style');
    noTransitions.textContent =
      '*,*::before,*::after{transition:none!important}';
    document.head.append(noTransitions);

    root.dataset['theme'] = choice;
    root.classList.toggle('dark', isDark);
    root.style.colorScheme = isDark ? 'dark' : 'light';
    // The page's own background, `--background`
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', isDark ? '#0a0a0a' : '#ffffff');

    // Makes the browser take the new colours now, while transitions are off
    getComputedStyle(root).getPropertyValue('color');
    setTimeout(() => noTransitions.remove());

    dispatchEvent(new Event('themechange'));
  };

  const onChoose = (event: Event) => {
    choice = (event as CustomEvent<ThemeChoice>).detail;
    try {
      localStorage.setItem('theme', choice);
    } catch {
      // Blocked storage, so the choice lasts until the page closes
    }
    apply();
  };

  // Another tab of the site saved a choice
  const onSave = (event: StorageEvent) => {
    if (event.key === 'theme') {
      choice = readChoice();
      apply();
    }
  };

  apply();
  device.addEventListener('change', apply);
  addEventListener('themechoose', onChoose);
  addEventListener('storage', onSave);

  return () => {
    device.removeEventListener('change', apply);
    removeEventListener('themechoose', onChoose);
    removeEventListener('storage', onSave);
  };
};

export const themeScript = `(${followTheme.toString()})()`;

export const chooseTheme = (choice: ThemeChoice) => {
  dispatchEvent(new CustomEvent('themechoose', { detail: choice }));
};

export const getThemeChoice = () =>
  (document.documentElement.dataset['theme'] ?? 'system') as ThemeChoice;

export const subscribeToTheme = (onChange: () => void) => {
  addEventListener('themechange', onChange);
  return () => removeEventListener('themechange', onChange);
};
