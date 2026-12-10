import { Link } from '@/components/ui/Link';
import { addresses } from '@/lib/addresses';

export const Logo = () => {
  return (
    <Link
      href={addresses.home.path}
      className="text-foreground text-base font-bold tracking-tight md:text-lg lg:text-xl"
    >
      Cantonese
      <span className="text-muted-foreground">.md</span>
    </Link>
  );
};
