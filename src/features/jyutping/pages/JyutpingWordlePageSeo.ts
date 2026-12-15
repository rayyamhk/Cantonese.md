import { addresses } from '@/lib/addresses';
import { pageSeo } from '@/lib/pageSeo';

export const jyutpingWordlePageSeo = () =>
  pageSeo({
    address: addresses.jyutpingWordle,
    title: 'Jyutdle',
    description:
      'Jyutdle：每日一隻中文字，用六次機會估出完整粵拼連聲調（1–6）。字母格按長度變化，幫你分清長短元音、韻尾同陰陽聲調。',
  });
