import { Backdrop } from '@/components/Backdrop';
import { Section } from '@/components/Section';
import { Typography } from '@/components/ui/Typography';
import { Layout } from '@/features/appShell/components/Layout';
import { JyutpingPractice } from '@/features/jyutping/components/JyutpingPractice';
import { JyutpingReference } from '@/features/jyutping/components/JyutpingReference';
import { jyutpingPracticePageSeo } from './JyutpingPracticePageSeo';

export const JyutpingPracticePage = () => {
  return (
    <Layout seo={jyutpingPracticePageSeo()}>
      <Section className="flex max-w-full flex-col items-center gap-6 text-center md:max-w-lg">
        <Backdrop />
        <Typography variant="h1">粵拼練習</Typography>
      </Section>
      {/* 聲母韻母聲調表 directly below the board */}
      <JyutpingPractice />
      <JyutpingReference />
    </Layout>
  );
};
