import type { ReactNode } from 'react';

// A character with its reading over it, wherever the site shows readings: in
// an article with 顯示粵拼, and in 粵拼轉換器. Sized in em, so the reading
// follows the text around it. That text needs room between its lines for the
// readings: give it leading-ruby, or with a text size, its modifier such as
// text-2xl/ruby, since cn drops a line height that comes before a text size.

// A little space on each side keeps a long reading such as loeng5 from running
// into the next one. The layout itself stays the browser's, so that headings
// and links keep their names without a space between characters.
export const Ruby = ({ children }: { children: ReactNode }) => (
  <ruby className="mx-[0.15em]">{children}</ruby>
);

// Screen readers read the text as written, without the readings. The padding
// lifts the reading a little off its character.
export const RubyReading = ({ children }: { children: ReactNode }) => (
  <rt
    aria-hidden
    className="text-muted-foreground pb-[0.3em] text-[max(0.5em,11px)]"
  >
    {children}
  </rt>
);
