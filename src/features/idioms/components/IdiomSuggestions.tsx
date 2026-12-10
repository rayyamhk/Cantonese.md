import type { Idiom } from '@/features/idioms/lib/idiomSchema';
import { idiomCards } from './IdiomCard';
import { Suggestions } from './Suggestions';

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
