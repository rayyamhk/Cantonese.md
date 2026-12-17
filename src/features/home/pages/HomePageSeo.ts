import { addresses } from '@/lib/addresses';
import { pageSeo } from '@/lib/pageSeo';

export const homePageSeo = () =>
  pageSeo({
    address: addresses.home,
    title: '開源粵語知識庫',
    description:
      '一個開源嘅粵語知識庫，收錄歇後語、俗語同文化。所有內容都用 Markdown 寫，可以用嚟保育粵語，亦可以攞嚟訓練 AI。',
  });
