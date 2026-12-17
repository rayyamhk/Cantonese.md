import { useState, useSyncExternalStore } from 'react';
import { createKeptValue } from '@/lib/keptValue';

// The 輔助鍵盤 switch, which a host shows above the assist keyboard
export type AssistSwitch = {
  isOn: boolean;
  onChange: (isOn: boolean) => void;
};

const ON = '1';

// One for every host, so a reader who turns it on in one game finds it on in
// the others. A new name would lose what every reader has kept under it.
const keptSwitch = createKeptValue('jyutping:assist-keyboard');

const isKeptOn = () => keptSwitch.read() === ON;

// The 輔助鍵盤 switch, kept in the reader's browser for every host and their
// next visit. It is off until the browser has read it, as the page's HTML
// cannot know it, and where storage is blocked it is kept for this page only.
export const useAssistSwitch = (): AssistSwitch => {
  const keptIsOn = useSyncExternalStore(
    keptSwitch.subscribe,
    isKeptOn,
    () => false,
  );
  // What the reader chose where the browser could not keep it, for this page
  // only; null once the browser keeps it
  const [pageOnlyIsOn, setPageOnlyIsOn] = useState<boolean | null>(null);

  const onChange = (isOn: boolean) => {
    const isWritten = isOn ? keptSwitch.write(ON) : keptSwitch.remove();
    // Read back, as a browser may write what it cannot read
    setPageOnlyIsOn(isWritten && isKeptOn() === isOn ? null : isOn);
  };

  return { isOn: pageOnlyIsOn ?? keptIsOn, onChange };
};
