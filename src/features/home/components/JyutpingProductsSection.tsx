import { Section } from '@/components/Section';
import { Badge } from '@/components/ui/Badge';
import { Icon } from '@/components/ui/Icon';
import { Link } from '@/components/ui/Link';
import { Typography } from '@/components/ui/Typography';
import {
  type JyutpingProduct,
  jyutpingProducts,
} from '@/features/jyutping/lib/jyutpingProducts';
import { cn } from '@/lib/utils';

type JyutpingProductsSectionProps = {
  products?: JyutpingProduct[];
};

// A bento of the products on the home page. A large tile spans two rows, and
// the dense flow fills any gap the tiles after it leave.
export const JyutpingProductsSection = ({
  products = jyutpingProducts,
}: JyutpingProductsSectionProps) => {
  return (
    <Section title="玩下粵拼" subtitle="每日一題，邊玩邊學識拼粵語。">
      <ul className="grid grid-flow-row-dense gap-3 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
        {products
          .filter(({ onHome }) => onHome)
          .map((product) => (
            <li
              key={product.address.path}
              className={cn(product.homeTile === 'large' && 'md:row-span-2')}
            >
              <ProductTile product={product} />
            </li>
          ))}
      </ul>
    </Section>
  );
};

const ProductTile = ({ product }: { product: JyutpingProduct }) => {
  const { label, address, description, icon: ProductIcon, daily } = product;
  const isLarge = product.homeTile === 'large';

  return (
    <Link
      href={address.path}
      className="group bg-card text-card-foreground ring-foreground/5 dark:ring-foreground/10 focus-visible:ring-ring relative flex h-full flex-col gap-4 overflow-hidden rounded-4xl p-6 shadow-sm ring-1 transition duration-200 outline-none hover:-translate-y-1 hover:shadow-lg focus-visible:ring-3 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      {isLarge && (
        <ProductIcon className="text-foreground/5 pointer-events-none absolute -right-8 -bottom-8 hidden size-48 transition-transform duration-300 group-hover:-rotate-6 motion-reduce:transition-none md:block" />
      )}
      <div className="flex items-start justify-between gap-4">
        <Icon>
          <ProductIcon />
        </Icon>
        {daily && <Badge variant="secondary">每日一題</Badge>}
      </div>
      <div className="relative flex flex-col gap-2 md:mt-auto">
        <Typography as="h3" variant={isLarge ? 'h3' : 'h4'}>
          {label}
        </Typography>
        <Typography variant="muted">{description}</Typography>
      </div>
    </Link>
  );
};
