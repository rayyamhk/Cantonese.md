import { Backdrop } from '@/components/Backdrop';
import { Layout } from '@/components/Layout';
import { Section } from '@/components/Section';
import { Typography } from '@/components/ui/Typography';
import { EntryList } from '@/features/idioms/components/EntryList';
import { GuessingGame } from '@/features/idioms/components/GuessingGame';
import { idiomCards } from '@/features/idioms/components/IdiomCard';
import { idiomsLabel } from '@/features/idioms/lib/idiomsLabel';
import { idiomListPageSeo } from './IdiomListPageSeo';
import type { IdiomListPageProps } from './IdiomListPageStaticProps';

export const IdiomListPage = ({
  firstPage,
  entryCount,
}: IdiomListPageProps) => {
  return (
    <Layout seo={idiomListPageSeo()}>
      <Section className="flex max-w-4xl flex-col items-center gap-8">
        <Backdrop />
        <Typography variant="h1">{idiomsLabel}</Typography>
        <Typography
          variant="lead"
          className="text-center sm:max-w-xl md:max-w-3xl"
        >
          歇後語係粵語文化入面最有智慧嘅表達方式，分做「謎面」同「謎底」兩部分。謎面通常係一個比喻或者情景，謎底先係真正嘅意思，一般留俾你自己去諗。歇後語大致分兩類：一種靠邏輯推理，另一種玩諧音。每一句歇後語都帶住嗰個年代同地方嘅社會文化，係真正嘅民間智慧結晶。
        </Typography>
      </Section>
      <GuessingGame />
      <EntryList
        cards={idiomCards}
        firstPage={firstPage}
        entryCount={entryCount}
      />
    </Layout>
  );
};
