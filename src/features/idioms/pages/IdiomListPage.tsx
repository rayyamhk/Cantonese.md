import { Backdrop } from '@/components/Backdrop';
import { Section } from '@/components/Section';
import { Typography } from '@/components/ui/Typography';
import { Layout } from '@/features/appShell/components/Layout';
import { GuessingGame } from '@/features/idioms/components/GuessingGame';
import { IdiomCardGrid } from '@/features/idioms/components/IdiomCardGrid';
import { IdiomIndex } from '@/features/idioms/components/IdiomIndex';
import { idiomsLabel } from '@/features/idioms/lib/idiomsLabel';
import { idiomListPageSeo } from './IdiomListPageSeo';
import type { IdiomListPageProps } from './IdiomListPageStaticProps';

export const IdiomListPage = ({ newest, idiomIndex }: IdiomListPageProps) => {
  return (
    <Layout seo={idiomListPageSeo()}>
      <Section className="flex max-w-4xl flex-col items-center gap-8">
        <Backdrop />
        <Typography variant="h1">{idiomsLabel}</Typography>
        <Typography
          variant="lead"
          className="text-center sm:max-w-xl md:max-w-3xl"
        >
          歇後語係粵語入面最有智慧嘅講法之一，分做「謎面」同「謎底」兩截。謎面通常係一個比喻或者情景，謎底先係真正嘅意思，一般留返俾你自己諗。歇後語大致分兩類：一類靠推理，一類玩諧音。每句歇後語都帶住嗰個年代、嗰個地方嘅風土人情，係真正嘅民間智慧。
        </Typography>
      </Section>
      <GuessingGame />
      <Section
        title="最新歇後語"
        subtitle="新加嘅歇後語，翻轉睇謎底"
        id="newest"
      >
        <IdiomCardGrid idioms={newest} />
      </Section>
      <IdiomIndex groups={idiomIndex} />
    </Layout>
  );
};
