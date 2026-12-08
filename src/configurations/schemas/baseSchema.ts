import { z } from 'zod';

// A syllable of Jyutping: letters, then a tone from 1 to 6
export const jyutpingSyllable = /[a-z]{1,7}[1-6]/;

const jyutpingRegex = new RegExp(
  `^${jyutpingSyllable.source}( ${jyutpingSyllable.source})*$`,
);

export const JyutpingSchema = z
  .string()
  .regex(jyutpingRegex, 'Invalid Jyutping format');

const IdSchema = z.string().regex(/^[a-zA-Z0-9]{12}$/, 'Invalid ID format');

export const BaseFrontmatterSchema = z.object({
  id: IdSchema,
});
