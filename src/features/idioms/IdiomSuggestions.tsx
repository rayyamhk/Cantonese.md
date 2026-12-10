import { idiomCards } from '@/components/content/idioms/IdiomCard';
import { Suggestions } from '@/components/content/Suggestions';
import type { EntrySummary } from '@/configurations/types';

type IdiomSuggestionsProps = {
  initialEntries: EntrySummary<'idioms'>[];
  currentFileName?: string;
};

export const IdiomSuggestions = (props: IdiomSuggestionsProps) => (
  <Suggestions
    contentType="idioms"
    title="歇後語"
    subtitle="細味歇後語，感受粵語嘅智慧同幽默。"
    cards={idiomCards}
    {...props}
  />
);
