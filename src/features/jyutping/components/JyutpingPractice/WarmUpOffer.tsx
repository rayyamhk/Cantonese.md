import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { Typography } from '@/components/ui/Typography';
import { useHasSeen } from '@/features/jyutping/hooks/useHasSeen';
import { createSeenDialog } from '@/features/jyutping/lib/seenDialog';
import { storageKeys } from './storageKeys';

// A score or a mistake kept is from before the offer, or from a reader who has
// answered it
const offer = createSeenDialog(storageKeys.warmUpOffered, [
  storageKeys.bestScore,
  storageKeys.mistakes,
]);

type WarmUpOfferProps = {
  startWarmUp: () => void;
  startPractice: () => void;
};

// Asks a reader on their first visit whether to warm up, once. Both answers go
// on to a field, so the dialog leaves the focus to them.
export const WarmUpOffer = ({
  startWarmUp,
  startPractice,
}: WarmUpOfferProps) => {
  const hasSeen = useHasSeen(offer);
  // Even where the browser could not keep that it was
  const [isAnswered, setIsAnswered] = useState(false);

  const answer = (start: () => void) => {
    setIsAnswered(true);
    offer.markSeen();
    start();
  };

  return (
    <Dialog
      open={!hasSeen && !isAnswered}
      // Closed any other way, such as with Escape
      onOpenChange={(isOpen) => !isOpen && answer(startPractice)}
    >
      <DialogContent finalFocus={false} className="text-left">
        <DialogHeader className="gap-3">
          <DialogTitle className="pe-10 text-lg">第一次玩？</DialogTitle>
          <DialogDescription render={<div />} className="flex flex-col gap-2">
            <Typography variant="label" className="leading-6">
              你講咗咁多年廣東話，識唔識拼？學校冇教，唔係你問題。
            </Typography>
            <Typography variant="muted">
              先熱下身：10 個香港姓氏，由淺入深，每題學一樣嘢。
            </Typography>
          </DialogDescription>
        </DialogHeader>
        {/* 先熱身 first, as it takes the focus when the dialog opens */}
        <DialogFooter className="flex-col sm:justify-start">
          <Button size="lg" onClick={() => answer(startWarmUp)}>
            先熱身
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={() => answer(startPractice)}
          >
            直接開始
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
