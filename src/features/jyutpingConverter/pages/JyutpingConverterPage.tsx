import { Backdrop } from '@/components/Backdrop';
import { Section } from '@/components/Section';
import { Typography } from '@/components/ui/Typography';
import { Layout } from '@/features/appShell/components/Layout';
import { JyutpingConverter } from '@/features/jyutpingConverter/components/JyutpingConverter';
import { jyutpingConverterPageSeo } from './JyutpingConverterPageSeo';

export const JyutpingConverterPage = () => {
  return (
    <Layout seo={jyutpingConverterPageSeo()}>
      <Section className="flex max-w-full flex-col items-center gap-6 text-center md:max-w-2xl">
        <Backdrop />
        <Typography variant="h1">粵拼轉換器</Typography>
      </Section>
      <Section className="max-w-3xl">
        <JyutpingConverter />
      </Section>
    </Layout>
  );
};
