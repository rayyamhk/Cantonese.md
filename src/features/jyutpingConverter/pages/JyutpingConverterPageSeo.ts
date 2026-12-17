import { addresses, converterBannerImageUrl } from '@/lib/addresses';
import { pageSeo } from '@/lib/pageSeo';

export const jyutpingConverterPageSeo = () =>
  pageSeo({
    address: addresses.jyutpingConverter,
    title: '粵拼轉換器',
    description: '即時將中文字、詞語同句子轉做粵拼，一撳就複製到。',
    imageUrl: converterBannerImageUrl,
  });
