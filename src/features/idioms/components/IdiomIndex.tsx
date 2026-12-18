import { Section } from '@/components/Section';
import { Link } from '@/components/ui/Link';
import { Typography } from '@/components/ui/Typography';
import type { IdiomIndexGroup } from '@/features/idioms/lib/idiomIndex';
import { addresses } from '@/lib/addresses';

type IdiomIndexProps = {
  groups: IdiomIndexGroup[];
};

const groupId = (letter: string) => `index-${letter.toLowerCase()}`;

// Every idiom as a link, grouped by the first letter of its Jyutping. Unlike
// the cards, it is all in the HTML of the page.
export const IdiomIndex = ({ groups }: IdiomIndexProps) => (
  <Section
    title="全部歇後語"
    subtitle="跟謎面頭一個字嘅粵拼，由 A 排到 Z"
    id="index"
    className="scroll-mt-16"
  >
    <nav aria-label="跳去字母" className="mb-8">
      <ul className="flex flex-wrap justify-center gap-x-3 gap-y-2">
        {groups.map(({ letter }) => (
          <li key={letter}>
            <a
              href={`#${groupId(letter)}`}
              className="text-primary font-mono underline-offset-4 hover:underline"
            >
              {letter}
            </a>
          </li>
        ))}
      </ul>
    </nav>
    {/* Centred on a phone, as the title and the letters are */}
    <div className="flex flex-col gap-8 text-center sm:text-left">
      {groups.map(({ letter, idioms }) => (
        <section
          key={letter}
          id={groupId(letter)}
          aria-labelledby={`${groupId(letter)}-heading`}
          className="scroll-mt-24"
        >
          <Typography
            as="h3"
            variant="h4"
            id={`${groupId(letter)}-heading`}
            className="mb-3 border-b pb-2 font-mono"
          >
            {letter}
          </Typography>
          <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
            {idioms.map(({ fileName, term, answer }) => (
              <li key={fileName}>
                <Link
                  href={addresses.idiom(fileName).path}
                  className="underline-offset-4 hover:underline"
                >
                  <span className="font-medium">{term}</span>
                  <span className="text-muted-foreground">──{answer}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  </Section>
);
