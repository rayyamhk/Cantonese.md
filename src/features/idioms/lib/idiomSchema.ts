import { z } from 'zod';
import type { EntryHistory } from './entryHistory';

// A syllable of Jyutping: letters, then a tone from 1 to 6
export const jyutpingSyllable = /[a-z]{1,7}[1-6]/;

const jyutpingRegex = new RegExp(
  `^${jyutpingSyllable.source}( ${jyutpingSyllable.source})*$`,
);

export const JyutpingSchema = z
  .string()
  .regex(jyutpingRegex, 'Invalid Jyutping format');

const IdSchema = z.string().regex(/^[a-zA-Z0-9]{12}$/, 'Invalid ID format');

// Each Chinese character has one syllable, so a missing or extra syllable is
// a mistake in the Jyutping that readers see and search by
const pairedFields = [
  ['term', 'termJyutping'],
  ['answer', 'answerJyutping'],
] as const;

export const IdiomFrontmatterSchema = z
  .object({
    id: IdSchema,
    term: z.string().min(1),
    termJyutping: JyutpingSchema,
    answer: z.string().min(1),
    answerJyutping: JyutpingSchema,
    explanation: z.string().min(1),
  })
  .superRefine((frontmatter, context) => {
    for (const [field, jyutpingField] of pairedFields) {
      const jyutping = frontmatter[jyutpingField];

      // Its format is reported on its own
      if (!JyutpingSchema.safeParse(jyutping).success) {
        continue;
      }

      const characterCount =
        frontmatter[field].match(/\p{Script=Han}/gu)?.length ?? 0;
      const syllableCount = jyutping.split(' ').length;

      if (characterCount !== syllableCount) {
        context.addIssue({
          code: 'custom',
          path: [jyutpingField],
          message: `Has ${syllableCount} syllables for the ${characterCount} characters of ${field}`,
        });
      }
    }
  });

export type IdiomFrontmatter = z.infer<typeof IdiomFrontmatterSchema>;

// The frontmatter of an idiom, with its history and the name of its file
export type Idiom = IdiomFrontmatter &
  EntryHistory & {
    fileName: string;
  };

export type IdiomEntry = Idiom & {
  content: string;
};
