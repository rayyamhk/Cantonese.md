import { idiomCards } from '@/components/content/idioms/IdiomCard';
import { Suggestions } from '@/components/content/Suggestions';
import type { Idiom } from '@/features/idioms/idiomSchema';

type IdiomSuggestionsProps = {
  initialEntries: Idiom[];
  currentFileName?: string;
};

export const IdiomSuggestions = (props: IdiomSuggestionsProps) => (
  <Suggestions
    title="歇後語"
    subtitle="細味歇後語，感受粵語嘅智慧同幽默。"
    cards={idiomCards}
    {...props}
  />
);
