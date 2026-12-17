import { addresses, practiceBannerImageUrl } from '@/lib/addresses';
import { pageSeo } from '@/lib/pageSeo';

export const jyutpingPracticePageSeo = () =>
  pageSeo({
    address: addresses.jyutpingPractice,
    title: '粵拼練習',
    description:
      '你講咗咁多年廣東話，識唔識拼？睇字打粵拼，練熟聲母、韻母同六個聲調。每局十題，題目嚟自 Cantonese.md 嘅歇後語，讀音全部由人手核對過。',
    imageUrl: practiceBannerImageUrl,
  });
