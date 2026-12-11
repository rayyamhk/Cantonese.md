import { type ClassValue, clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// Since tailwind-merge 3.7.1, `text-*` no longer removes an earlier `leading-*`.
// Typography relies on that, e.g. `text-base` overriding the code variant's `leading-none`.
// leading-ruby is the theme's line height for text with ruby readings.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: { leading: [{ leading: ['ruby'] }] },
    conflictingClassGroups: { 'font-size': ['leading'] },
  },
});

export const cn = (...inputs: ClassValue[]) => {
  return twMerge(clsx(inputs));
};

export const getDateString = (date: Date) => date.toISOString().slice(0, 10);
