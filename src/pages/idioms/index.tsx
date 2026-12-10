import { Backdrop } from '@/components/Backdrop';
import { EntryList } from '@/components/content/EntryList';
import { GuessingGame } from '@/components/content/idioms/GuessingGame';
import { idiomCards } from '@/components/content/idioms/IdiomCard';
import { Layout } from '@/components/Layout';
import { Section } from '@/components/Section';
import { Typography } from '@/components/ui/Typography';
import { contentRegistry } from '@/configurations/registry';
import { idiomListSeo } from '@/features/idioms/idiomSeo';
import {
  getIdiomListStaticProps,
  type IdiomListPageProps,
} from '@/features/idioms/idiomStaticProps';
import { dataAddresses } from '@/lib/addresses';

export default function IdiomListPage({
  firstPage,
  entryCount,
}: IdiomListPageProps) {
  return (
    <Layout seo={idiomListSeo()}>
      <Section className="flex max-w-4xl flex-col items-center gap-8">
        <Backdrop />
        <Typography variant="h1">{contentRegistry.idioms.label}</Typography>
        <Typography
          variant="lead"
          className="text-center sm:max-w-xl md:max-w-3xl"
        >
          歇後語係粵語文化入面最有智慧嘅表達方式，分做「謎面」同「謎底」兩部分。謎面通常係一個比喻或者情景，謎底先係真正嘅意思，一般留俾你自己去諗。歇後語大致分兩類：一種靠邏輯推理，另一種玩諧音。每一句歇後語都帶住嗰個年代同地方嘅社會文化，係真正嘅民間智慧結晶。
        </Typography>
      </Section>
      <GuessingGame />
      <EntryList
        summariesAddress={dataAddresses.entrySummaries('idioms')}
        cards={idiomCards}
        firstPage={firstPage}
        entryCount={entryCount}
      />
    </Layout>
  );
}

export const getStaticProps = getIdiomListStaticProps;
