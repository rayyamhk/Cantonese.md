import { Typography } from '@/components/ui/Typography';
import { cn } from '@/lib/utils';
import { Container } from './Container';

type SectionProps = {
  title?: React.ReactNode; // A string becomes the heading; anything else shows as it is
  subtitle?: string;
  actionButton?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  id?: string; // So that an address can lead to it, as in /idioms#guess
};

// One row of a page. Two in a row share the space between them, half from each,
// so that it is the same on every page: a page sets no vertical padding itself.
export const Section = ({
  title,
  subtitle,
  actionButton,
  children,
  className,
  id,
}: SectionProps) => {
  const isHeaderVisible = title || subtitle || actionButton;
  return (
    <Container
      id={id}
      className={cn('py-6 first:pt-0 last:pb-0 md:py-8 lg:py-10', className)}
    >
      {isHeaderVisible && (
        <div className="relative mb-8 flex flex-col items-center gap-3">
          {typeof title === 'string'
            ? title && <Typography variant="h2">{title}</Typography>
            : title}
          {subtitle && <Typography variant="muted">{subtitle}</Typography>}
          {actionButton && (
            <div className="absolute top-1/2 right-0 -translate-y-1/2">
              {actionButton}
            </div>
          )}
        </div>
      )}
      {children}
    </Container>
  );
};
