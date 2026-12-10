import { z } from 'zod';
import {
  BaseFrontmatterSchema,
  JyutpingSchema,
} from '@/features/entries/frontmatterSchemas';
import type { Entry, EntrySummary } from '@/features/entries/types';

// Each Chinese character has one syllable, so a missing or extra syllable is
// a mistake in the Jyutping that readers see and search by
const pairedFields = [
  ['term', 'termJyutping'],
  ['answer', 'answerJyutping'],
] as const;

export const IdiomFrontmatterSchema = BaseFrontmatterSchema.extend({
  term: z.string().min(1),
  termJyutping: JyutpingSchema,
  answer: z.string().min(1),
  answerJyutping: JyutpingSchema,
  explanation: z.string().min(1),
}).superRefine((frontmatter, context) => {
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

export type Idiom = EntrySummary<IdiomFrontmatter>;

export type IdiomEntry = Entry<IdiomFrontmatter>;
