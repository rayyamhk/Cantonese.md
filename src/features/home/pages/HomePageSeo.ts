import { addresses } from '@/lib/addresses';
import { pageSeo } from '@/lib/pageSeo';

export const homePageSeo = () =>
  pageSeo({
    address: addresses.home,
    title: '開源粵語知識庫',
    description:
      '一個開源嘅粵語知識庫，收錄歇後語、俗語同文化。所有內容用 Markdown 格式保存，為粵語保育同 AI 訓練提供高質素嘅數據。',
  });
