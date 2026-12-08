import { Typography } from '@/components/ui/Typography';
import { Backdrop } from '@/components/Backdrop';
import { Layout } from '@/components/Layout';
import { Section } from '@/components/Section';
import { JyutpingPractice } from '@/components/features/jyutpingPractice/JyutpingPractice';
import { addresses } from '@/lib/addresses';

export default function JyutpingPracticePage() {
  return (
    <Layout
      seo={{
        title: '粵拼練習',
        description:
          '睇字打粵拼，練熟聲母、韻母同六個聲調。每局十題，題目嚟自 Cantonese.md 嘅歇後語，讀音全部經人手核對。',
        canonicalUrl: addresses.jyutpingPractice.canonicalUrl,
        ogType: 'website',
      }}
    >
      <Section className="flex max-w-full flex-col items-center gap-6 text-center md:max-w-lg">
        <Backdrop />
        <Typography variant="h1">粵拼練習</Typography>
        <Typography variant="lead">睇字打粵拼，聲調都要啱！</Typography>
      </Section>
      <JyutpingPractice />
    </Layout>
  );
}
