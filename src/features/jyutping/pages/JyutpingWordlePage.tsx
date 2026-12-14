import { Backdrop } from '@/components/Backdrop';
import { Section } from '@/components/Section';
import { Typography } from '@/components/ui/Typography';
import { Layout } from '@/features/appShell/components/Layout';
import { JyutpingReference } from '@/features/jyutping/components/JyutpingReference';
import { JyutpingWordle } from '@/features/jyutping/components/JyutpingWordle';
import { jyutpingWordlePageSeo } from './JyutpingWordlePageSeo';

export const JyutpingWordlePage = () => {
  return (
    <Layout seo={jyutpingWordlePageSeo()}>
      <Section className="flex max-w-full flex-col items-center gap-4 text-center md:max-w-lg">
        <Backdrop />
        <Typography variant="h1">粵拼Wordle</Typography>
      </Section>
      <JyutpingWordle />
      <JyutpingReference />
    </Layout>
  );
};
