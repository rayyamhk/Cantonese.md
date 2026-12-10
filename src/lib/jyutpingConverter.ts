// to-jyutping, which gives the Jyutping of any Chinese text. It's large, so it
// is downloaded only when a page first needs it, and kept for every later page.

import type ToJyutping from 'to-jyutping';

// Only what the site uses, so that a test can fake it
export type JyutpingConverter = Pick<
  typeof ToJyutping,
  'getJyutpingList' | 'getJyutpingCandidates'
>;

export const loadJyutpingConverter = async (): Promise<JyutpingConverter> => {
  const { default: converter } = await import('to-jyutping');
  return converter;
};
