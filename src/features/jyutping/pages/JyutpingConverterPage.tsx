import { Backdrop } from '@/components/Backdrop';
import { Section } from '@/components/Section';
import { Typography } from '@/components/ui/Typography';
import { Layout } from '@/features/appShell/components/Layout';
import { TextConverter } from '@/features/jyutping/components/TextConverter';
import { jyutpingConverterPageSeo } from './JyutpingConverterPageSeo';

export const JyutpingConverterPage = () => {
  return (
    <Layout seo={jyutpingConverterPageSeo()}>
      <Section className="flex max-w-full flex-col items-center gap-6 text-center md:max-w-2xl">
        <Backdrop />
        <Typography variant="h1">粵拼轉換器</Typography>
        <Typography variant="lead">
          打入或者貼上中文字、詞語同句子，即時睇到每個字嘅粵拼，仲可以一撳複製成句粵拼。
        </Typography>
      </Section>
      <Section className="max-w-3xl">
        <TextConverter />
      </Section>
    </Layout>
  );
};
