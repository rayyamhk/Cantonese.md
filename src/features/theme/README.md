# Theme

Light or dark: what the reader chose, or else what their device uses. The choice is kept in `localStorage` under `theme`.

## How it works

The HTML is made once for everyone, so it can't know the theme, and React starts too late to set it without a flash. So a script in the `<head>` sets it before the page paints:

```text
_document.tsx puts themeScript in the <head>
  → followTheme sets .dark on <html>, then follows the device, the reader and other tabs
  ⇄ events on window: themechoose asks for a theme, themechange says it changed
  → ThemeSwitch, in the header
```

## Changing it

- **`followTheme` can use nothing from outside its own body**, not even a constant of the same file, as it goes into the page as text. TypeScript and lint don't notice, but the `themeScript` test does.
- **Style with `dark:` classes**, rather than reading the theme in React. The HTML would hold the wrong one until React starts.
- **The page's background is written in three places**: `--background` in `globals.css`, the colours in `followTheme`, and `theme-color` in `_document.tsx`. Change them together.
