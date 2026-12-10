// Server only

import { idiomEntries } from './idiomEntries';

// An idiom with problems only breaks its own page, so other pages leave it out.
// It cannot be left out of a build, because `gen:api` and its own page both fail.
export const listValidIdioms = () => idiomEntries.list({ skipInvalid: true });
