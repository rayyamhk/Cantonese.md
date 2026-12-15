import { Backdrop } from '@/components/Backdrop';
import { Section } from '@/components/Section';
import { Typography } from '@/components/ui/Typography';
import { Layout } from '@/features/appShell/components/Layout';
import {
  Jyutdle,
  JyutdleInstructions,
} from '@/features/jyutping/components/Jyutdle';
import { JyutpingReference } from '@/features/jyutping/components/JyutpingReference';
import { jyutdlePageSeo } from './JyutdlePageSeo';

export const JyutdlePage = () => {
  return (
    <Layout seo={jyutdlePageSeo()}>
      <Section className="flex max-w-full flex-col items-center gap-6 text-center md:max-w-lg">
        <Backdrop />
        <Typography variant="h1">粵拼Jyutdle</Typography>
        {/* Opens by itself on a first visit */}
        <JyutdleInstructions />
      </Section>
      <Jyutdle />
      <JyutpingReference />
    </Layout>
  );
};
