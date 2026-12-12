import { Backdrop } from '@/components/Backdrop';
import { Section } from '@/components/Section';
import { Typography } from '@/components/ui/Typography';
import { Layout } from '@/features/appShell/components/Layout';
import {
  JyutpingLadder,
  LadderInstructions,
} from '@/features/jyutping/components/JyutpingLadder';
import { JyutpingReference } from '@/features/jyutping/components/JyutpingReference';
import { jyutpingLadderPageSeo } from './JyutpingLadderPageSeo';

export const JyutpingLadderPage = () => {
  return (
    <Layout seo={jyutpingLadderPageSeo()}>
      <Section className="flex max-w-full flex-col items-center gap-6 text-center md:max-w-lg">
        <Backdrop />
        <Typography variant="h1">粵拼Ladder</Typography>
        <Typography variant="lead">
          由起點行到終點。每一步打一個字，佢嘅粵拼同上一步只可以差一樣：聲母、韻母或者聲調。
        </Typography>
        {/* Opens by itself on a first visit */}
        <LadderInstructions />
      </Section>
      {/* 粵拼對照表 directly below the board */}
      <JyutpingLadder />
      <JyutpingReference />
    </Layout>
  );
};
