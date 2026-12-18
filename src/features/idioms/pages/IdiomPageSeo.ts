import type { IdiomEntry } from '@/features/idioms/lib/idiomSchema';
import { addresses, githubAddresses } from '@/lib/addresses';
import { pageSeo } from '@/lib/pageSeo';
import { idiomListCrumb, idiomTermSetId } from './IdiomListPageSeo';

export const idiomPageSeo = (entry: IdiomEntry) => {
  const address = addresses.idiom(entry.fileName);
  const explanation = entry.explanation.endsWith('。')
    ? entry.explanation.slice(0, -1)
    : entry.explanation;
  return pageSeo({
    address,
    title: `${entry.term}──${entry.answer}：歇後語意思同例句`,
    description: `粵語歇後語「${entry.term}──${entry.answer}」，${explanation}。即刻睇呢個歇後語嘅詳細解釋、典故由來同生活化例句。`,
    breadcrumb: [idiomListCrumb, { name: entry.term, address }],
    mainEntity: {
      '@type': 'DefinedTerm',
      '@id': address.jsonLdId('defined_term'),
      name: entry.term,
      // A definition, without the invitation to read the page
      description: `${entry.answer}：${entry.explanation}`,
      inDefinedTermSet: { '@id': idiomTermSetId },
      url: address.canonicalUrl,
    },
    article: {
      publishedTime: entry.createdAt,
      modifiedTime: entry.updatedAt,
      authors: entry.contributors
        .filter((contributor) => 'login' in contributor)
        .map(({ login }) => githubAddresses.profile(login)),
    },
  });
};
