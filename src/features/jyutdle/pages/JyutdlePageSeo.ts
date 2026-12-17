import { addresses, jyutdleBannerImageUrl } from '@/lib/addresses';
import { pageSeo } from '@/lib/pageSeo';

export const jyutdlePageSeo = () =>
  pageSeo({
    address: addresses.jyutdle,
    title: '粵拼Jyutdle',
    description:
      '粵拼Jyutdle：每日一隻中文字，用六次機會估出完整粵拼連聲調（1–6），玩法靈感來自 Wordle。字母格按長度變化，幫你分清長短元音、韻尾同陰陽聲調。',
    imageUrl: jyutdleBannerImageUrl,
  });
