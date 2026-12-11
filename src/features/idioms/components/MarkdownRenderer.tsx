import ReactMarkdown, { type Components } from 'react-markdown';
import { Link } from '@/components/ui/Link';
import { Separator } from '@/components/ui/Separator';
import { Typography } from '@/components/ui/Typography';
import { rehypeJyutping } from '@/features/idioms/lib/jyutpingReadings';
import type { JyutpingConverter } from '@/lib/jyutpingConverter';
import { cn } from '@/lib/utils';

type MarkdownRendererProps = {
  content: string;
  converter?: JyutpingConverter; // Shows a reading for each character
};

const components: Components = {
  h1: () => null,
  h2: ({ children }) => (
    <Typography variant="h2" className="mt-10 mb-6 first:mt-0">
      {children}
    </Typography>
  ),
  h3: ({ children }) => (
    <Typography variant="h3" className="mt-8 mb-6 first:mt-0">
      {children}
    </Typography>
  ),
  h4: ({ children }) => (
    <Typography variant="h4" className="mt-8 mb-6 first:mt-0">
      {children}
    </Typography>
  ),
  h5: ({ children }) => (
    <Typography variant="h5" className="mt-6 mb-4 first:mt-0">
      {children}
    </Typography>
  ),
  h6: ({ children }) => (
    <Typography variant="h6" className="mt-6 mb-4 first:mt-0">
      {children}
    </Typography>
  ),
  p: ({ children }) => (
    <Typography variant="body" className="mb-6 last:mb-0">
      {children}
    </Typography>
  ),
  // One element for the text, so that a link to another site, which lays out
  // its text and icon as a row, does not space out each character's reading
  a: ({ children, href }) => (
    <Link href={href ?? '#'} className="underline underline-offset-4">
      <span>{children}</span>
    </Link>
  ),
  ul: ({ children }) => (
    <ul className="ml-6 list-disc [&>li]:mt-2">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="ml-6 list-decimal [&>li]:mt-2">{children}</ol>
  ),
  li: ({ children }) => <Typography as="li">{children}</Typography>,
  blockquote: ({ children }) => (
    <Typography variant="blockquote" className="mb-6">
      {children}
    </Typography>
  ),
  code: ({ children }) => <Typography variant="code">{children}</Typography>,
  hr: () => <Separator />,
};

// While readings are shown, a little space around each character keeps a
// long reading such as loeng5 from running into the next one, as it does in
// the browser's own ruby layout. The layout itself stays the browser's, so
// that headings and links keep their names without a space between characters.
const readingClassNames = [
  // Room for the readings between lines, also in a quote, which sets its own
  '[&_:is(p,li,blockquote)]:leading-[3] [&_blockquote_p]:leading-[3]',
  '[&_ruby]:mx-[0.15em]',
  // The padding lifts each reading a little off its character
  '[&_rt]:text-[max(0.7em,11px)] [&_rt]:pb-[0.3em] [&_rt]:text-muted-foreground',
];

export const MarkdownRenderer = ({
  content,
  converter,
}: MarkdownRendererProps) => (
  <article className={cn(converter && readingClassNames)}>
    <ReactMarkdown
      rehypePlugins={converter ? [[rehypeJyutping, converter]] : []}
      components={components}
    >
      {content}
    </ReactMarkdown>
  </article>
);
