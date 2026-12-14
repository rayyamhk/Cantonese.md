import { useState } from 'react';
import { IconShare } from '@tabler/icons-react';
import { CopyButton } from '@/components/CopyButton';
import { Button } from '@/components/ui/Button';

// Whether to open the device's own menu for sharing. Phones and tablets list
// the reader's apps there. On a computer it has few, so copying serves better.
const hasShareMenu = () =>
  typeof navigator !== 'undefined' &&
  'share' in navigator &&
  typeof matchMedia === 'function' &&
  matchMedia('(pointer: coarse)').matches;

type ShareButtonProps = {
  text: string;
  onAnnounce: (announcement: string) => void; // For a screen reader to say
};

export const ShareButton = ({ text, onAnnounce }: ShareButtonProps) => {
  const [canShare, setCanShare] = useState(hasShareMenu);

  const share = async () => {
    try {
      await navigator.share({ text });
    } catch (error) {
      // The reader closing the menu is no failure. After any other, such as
      // where the browser blocks it, the button copies instead.
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        setCanShare(false);
      }
    }
  };

  const look = { size: 'xl', className: 'w-full max-w-xs gap-2' } as const;
  return canShare ? (
    <Button {...look} onClick={share}>
      <IconShare className="size-5" aria-hidden />
      分享成績
    </Button>
  ) : (
    <CopyButton
      {...look}
      text={text}
      icon={<IconShare className="size-5" aria-hidden />}
      onAnnounce={onAnnounce}
    >
      分享成績
    </CopyButton>
  );
};
