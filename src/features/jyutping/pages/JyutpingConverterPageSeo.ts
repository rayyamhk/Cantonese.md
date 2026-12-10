import { addresses } from '@/lib/addresses';
import { pageSeo } from '@/lib/pageSeo';

export const jyutpingConverterPageSeo = () =>
  pageSeo({
    address: addresses.jyutpingConverter,
    title: '粵拼轉換器',
    description: '將中文字、詞語同句子轉做粵拼，多音字可以逐個揀讀音。',
  });
