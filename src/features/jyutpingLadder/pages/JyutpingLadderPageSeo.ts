import { addresses, ladderBannerImageUrl } from '@/lib/addresses';
import { pageSeo } from '@/lib/pageSeo';

export const jyutpingLadderPageSeo = () =>
  pageSeo({
    address: addresses.jyutpingLadder,
    title: '粵拼Ladder',
    description:
      '由一個字行到另一個字，每一步打一個字，粵拼同上一步只差聲母、韻母或者聲調。用最少步數行到終點，順便搞清楚粵拼點樣砌成。',
    imageUrl: ladderBannerImageUrl,
  });
