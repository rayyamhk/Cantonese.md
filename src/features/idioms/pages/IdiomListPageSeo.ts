import { idiomsLabel } from '@/features/idioms/lib/idiomsLabel';
import { addresses } from '@/lib/addresses';
import { pageLanguage, pageSeo } from '@/lib/pageSeo';

const listAddress = addresses.idioms;

// The list page in the breadcrumb of each idiom
export const idiomListCrumb = {
  name: idiomsLabel,
  address: listAddress,
};

// The set of idioms, which the list page declares and each idiom belongs to
export const idiomTermSetId = listAddress.jsonLdId('defined_term_set');

export const idiomListPageSeo = () => {
  const title = '廣東話歇後語大全：解構粵語民間智慧、意思與由來';
  const description =
    '收錄超過 200 個粵語歇後語，提供精準意思解釋、典故由來及生活化例句。暸解粵語文化必備手冊，助你探索和掌握最道地嘅粵語民間智慧。';
  return pageSeo({
    address: listAddress,
    title,
    description,
    breadcrumb: [idiomListCrumb],
    mainEntity: {
      '@type': 'DefinedTermSet',
      '@id': idiomTermSetId,
      // The set is the idioms, not the page that lists them
      name: title,
      description,
      url: listAddress.canonicalUrl,
      inLanguage: pageLanguage,
    },
  });
};
