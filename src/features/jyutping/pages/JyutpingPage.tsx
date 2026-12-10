import { Backdrop } from '@/components/Backdrop';
import { Section } from '@/components/Section';
import { Typography } from '@/components/ui/Typography';
import { Layout } from '@/features/appShell/components/Layout';
import { JyutpingPractice } from '@/features/jyutping/components/JyutpingPractice';
import { JyutpingReference } from '@/features/jyutping/components/JyutpingReference';
import { jyutpingPageSeo } from './JyutpingPageSeo';

export const JyutpingPage = () => {
  return (
    <Layout seo={jyutpingPageSeo()}>
      <Section className="flex max-w-full flex-col items-center gap-6 text-center md:max-w-lg">
        <Backdrop />
        <Typography variant="h1">粵拼練習</Typography>
      </Section>
      {/* 粵拼對照表 directly below the board */}
      <JyutpingPractice className="pb-0 md:pb-0 lg:pb-0" />
      <JyutpingReference className="pt-6 md:pt-8 lg:pt-8" />
    </Layout>
  );
};
