import { useState, useSyncExternalStore } from 'react';
import type { AssistSwitch } from '@/features/jyutpingPractice/components/JyutpingPractice/QuestionBoard';
import { storageKeys } from '@/features/jyutpingPractice/components/JyutpingPractice/storageKeys';
import { createKeptValue } from '@/lib/keptValue';

const ON = '1';

const kept = createKeptValue(storageKeys.assistKeyboard);

const isKeptOn = () => kept.read() === ON;

// The 輔助鍵盤 switch, kept in the reader's browser for their next visit. It is
// off until the browser has read it, as the page's HTML cannot know it, and
// where storage is blocked it is kept for this visit only.
export const useAssistSwitch = (): AssistSwitch => {
  const keptIsOn = useSyncExternalStore(kept.subscribe, isKeptOn, () => false);
  // What the reader chose where the browser could not keep it
  const [unkept, setUnkept] = useState<boolean | null>(null);

  const onChange = (isOn: boolean) => {
    const isWritten = isOn ? kept.write(ON) : kept.remove();
    // Read back, as a browser may write what it cannot read
    setUnkept(isWritten && isKeptOn() === isOn ? null : isOn);
  };

  return { isOn: unkept ?? keptIsOn, onChange };
};
