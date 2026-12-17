import { Backdrop } from '@/components/Backdrop';
import { Section } from '@/components/Section';
import { Layout } from '@/features/appShell/components/Layout';
import { Jyutdle } from '@/features/jyutdle/components/Jyutdle';
import { JyutdleHeading } from '@/features/jyutdle/components/JyutdleHeading';
import { JyutdleInstructions } from '@/features/jyutdle/components/JyutdleInstructions';
import { JyutpingReference } from '@/features/jyutping/components/JyutpingReference';
import { jyutdlePageSeo } from './JyutdlePageSeo';

export const JyutdlePage = () => {
  return (
    <Layout seo={jyutdlePageSeo()}>
      <Section className="flex max-w-full flex-col items-center gap-6 text-center md:max-w-lg">
        <Backdrop />
        <JyutdleHeading />
        {/* Opens by itself on a first visit */}
        <JyutdleInstructions />
      </Section>
      <Jyutdle />
      <JyutpingReference />
    </Layout>
  );
};
