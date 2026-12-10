import { JyutpingPractice } from '@/components/features/jyutpingPractice/JyutpingPractice';
import { JyutpingReference } from '@/components/features/jyutpingPractice/JyutpingReference';
import { Backdrop } from '@/shared/layout/Backdrop';
import { Layout } from '@/shared/layout/Layout';
import { Section } from '@/shared/layout/Section';
import { addresses } from '@/shared/lib/addresses';
import { pageSeo } from '@/shared/lib/pageSeo';
import { Typography } from '@/shared/ui/Typography';

export default function JyutpingPracticePage() {
  return (
    <Layout
      seo={pageSeo({
        address: addresses.jyutpingPractice,
        title: '粵拼練習',
        description:
          '睇字打粵拼，練熟聲母、韻母同六個聲調。每局十題，題目嚟自 Cantonese.md 嘅歇後語，讀音全部經人手核對。',
      })}
    >
      <Section className="flex max-w-full flex-col items-center gap-6 text-center md:max-w-lg">
        <Backdrop />
        <Typography variant="h1">粵拼練習</Typography>
      </Section>
      {/* 粵拼對照表 directly below the board */}
      <JyutpingPractice className="pb-0 md:pb-0 lg:pb-0" />
      <JyutpingReference className="pt-6 md:pt-8 lg:pt-8" />
    </Layout>
  );
}
