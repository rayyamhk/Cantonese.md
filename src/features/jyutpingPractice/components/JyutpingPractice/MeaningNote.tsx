import { Link } from '@/components/ui/Link';
import { Typography } from '@/components/ui/Typography';
import type { Meaning } from '@/features/jyutpingPractice/lib/jyutpingGame';

// What an answered phrase means, with the rest of the saying it is a part of.
// The status leaves it out, as it would hold up the result.
export const MeaningNote = ({ meaning }: { meaning: Meaning }) => (
  <div
    data-meaning
    className="motion-safe:animate-in motion-safe:fade-in border-foreground/10 mx-6 flex flex-col items-center gap-1 border-t py-4 text-center motion-safe:duration-300 md:mx-10"
  >
    {/* In a new tab, as leaving the page would lose the round */}
    <Link
      href={meaning.path}
      isNewTab
      className="font-semibold text-balance underline-offset-4 hover:underline [&_svg]:size-4 [&_svg]:shrink-0"
    >
      {meaning.saying}
    </Link>
    <Typography variant="muted" className="text-sm">
      {meaning.explanation}
    </Typography>
  </div>
);
