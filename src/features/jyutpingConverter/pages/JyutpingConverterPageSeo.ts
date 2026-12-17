import { addresses, converterBannerImageUrl } from '@/lib/addresses';
import { pageSeo } from '@/lib/pageSeo';

export const jyutpingConverterPageSeo = () =>
  pageSeo({
    address: addresses.jyutpingConverter,
    title: '粵拼轉換器',
    description: '將中文字、詞語同句子即時轉做粵拼，方便複製。',
    imageUrl: converterBannerImageUrl,
  });
