import { Section } from '@/components/Section';
import { Link } from '@/components/ui/Link';
import { Typography } from '@/components/ui/Typography';
import { jyutpingProducts } from '@/features/jyutping/lib/jyutpingProducts';
import { addresses } from '@/lib/addresses';

// Jyutdle first, as it asks the least of a reader who came for an idiom. The
// converter is a tool, not a game.
const games = [
  addresses.jyutdle,
  addresses.jyutpingPractice,
  addresses.jyutpingLadder,
].flatMap((address) =>
  jyutpingProducts.filter((product) => product.address === address),
);

// A row that leads from an idiom's page to the games of 粵拼, smaller than the
// tiles of the home page
export const JyutpingGames = () => (
  <Section title="玩下粵拼" subtitle="邊玩邊學粵拼。">
    <ul className="mx-auto grid max-w-4xl gap-3 md:grid-cols-3">
      {games.map(({ label, address, description, icon: GameIcon }) => (
        <li key={address.path}>
          <Link
            href={address.path}
            className="bg-card text-card-foreground ring-foreground/5 dark:ring-foreground/10 hover:bg-muted focus-visible:ring-ring flex h-full items-center gap-4 rounded-3xl p-4 shadow-sm ring-1 transition-colors outline-none focus-visible:ring-3"
          >
            <GameIcon className="text-muted-foreground size-6 shrink-0" />
            <div className="flex flex-col gap-0.5">
              <Typography as="h3" variant="label">
                {label}
              </Typography>
              <Typography variant="caption">{description}</Typography>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  </Section>
);
