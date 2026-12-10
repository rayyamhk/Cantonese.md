import type { IdiomEntry } from '@/features/idioms/idiomSchema';
import { idiomsLabel } from '@/features/idioms/idiomsLabel';
import { addresses, githubAddresses } from '@/shared/lib/addresses';
import { pageLanguage, pageSeo } from '@/shared/lib/pageSeo';

const listAddress = addresses.idioms;
const listCrumb = {
  name: idiomsLabel,
  address: listAddress,
};
const termSetId = listAddress.jsonLdId('defined_term_set');

export const idiomListSeo = () => {
  const title = '廣東話歇後語大全：解構粵語民間智慧、意思與由來';
  const description =
    '收錄超過 200 個粵語歇後語，提供精準意思解釋、典故由來及生活化例句。暸解粵語文化必備手冊，助你探索和掌握最道地嘅粵語民間智慧。';
  return pageSeo({
    address: listAddress,
    title,
    description,
    breadcrumb: [listCrumb],
    mainEntity: {
      '@type': 'DefinedTermSet',
      '@id': termSetId,
      // The set is the idioms, not the page that lists them
      name: title,
      description,
      url: listAddress.canonicalUrl,
      inLanguage: pageLanguage,
    },
  });
};

export const idiomEntrySeo = (entry: IdiomEntry) => {
  const address = addresses.idiom(entry.fileName);
  const explanation = entry.explanation.endsWith('。')
    ? entry.explanation.slice(0, -1)
    : entry.explanation;
  return pageSeo({
    address,
    title: `${entry.term}：歇後語解釋、典故由來及生活化例句`,
    description: `粵語歇後語「${entry.term}──${entry.answer}」，${explanation}。立即查看更多有關依個歇後語嘅詳細解釋、典故由來及生活化例句。`,
    breadcrumb: [listCrumb, { name: entry.term, address }],
    mainEntity: {
      '@type': 'DefinedTerm',
      '@id': address.jsonLdId('defined_term'),
      name: entry.term,
      // A definition, without the invitation to read the page
      description: `${entry.answer}：${entry.explanation}`,
      inDefinedTermSet: { '@id': termSetId },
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
