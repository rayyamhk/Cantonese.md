import { addresses } from '@/lib/addresses';
import { pageSeo } from '@/lib/pageSeo';

export const jyutpingPageSeo = () =>
  pageSeo({
    address: addresses.jyutping,
    title: '粵拼',
    description: '粵拼練習、粵拼轉換器同粵拼對照表：學識用粵拼寫低粵語嘅讀音。',
  });
