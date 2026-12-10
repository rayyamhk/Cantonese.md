import { Container } from '@/components/Container';
import { Logo } from '@/components/Logo';
import { githubAddresses } from '@/lib/addresses';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { Separator } from '@/shared/ui/Separator';
import { Typography } from '@/shared/ui/Typography';

export const Footer = () => {
  return (
    <footer>
      <Separator />
      <Container className="text-muted-foreground flex flex-col items-center gap-4 py-10 text-sm md:flex-row md:justify-between">
        <div className="flex flex-col items-center gap-1 md:items-start">
          <Logo />
          <Typography variant="muted">保育粵語，由你我做起。</Typography>
        </div>

        <div className="flex items-center gap-6">
          <ButtonLink
            href={githubAddresses.repository}
            variant="link"
            size="sm"
          >
            GitHub
          </ButtonLink>
          <span>© {new Date().getFullYear()} Cantonese.md</span>
        </div>
      </Container>
    </footer>
  );
};
