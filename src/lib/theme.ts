// The only place that decides whether the page is light or dark: the reader's saved
// choice (`light`, `dark` or `system`) if any, or else the device's setting.
//
// `followTheme` runs in the page before it paints, as the text of `themeScript`. So it
// may use nothing from outside its own body, not even the rest of this module.
export const followTheme = () => {
  const root = document.documentElement;
  const device = matchMedia('(prefers-color-scheme: dark)');

  const readChoice = () => {
    try {
      return localStorage.getItem('theme');
    } catch {
      return null; // Blocked storage, so the device decides
    }
  };

  const apply = () => {
    const choice = readChoice();
    const isDark = choice === 'dark' || (choice !== 'light' && device.matches);

    // Colours change at once, rather than fade where an element has a transition
    const noTransitions = document.createElement('style');
    noTransitions.textContent =
      '*,*::before,*::after{transition:none!important}';
    document.head.append(noTransitions);

    root.classList.toggle('dark', isDark);
    root.style.colorScheme = isDark ? 'dark' : 'light';
    // The page's own background, `--background`
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', isDark ? '#0a0a0a' : '#ffffff');

    // Makes the browser take the new colours now, while transitions are off
    getComputedStyle(root).getPropertyValue('color');
    setTimeout(() => noTransitions.remove());
  };

  apply();
  device.addEventListener('change', apply);
};

export const themeScript = `(${followTheme.toString()})()`;
