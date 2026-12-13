import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/Dialog';

type GiveUpButtonProps = {
  onGiveUp: () => void; // Once the reader says they mean it
};

// 睇答案, which asks first: there is one ladder a day, and a stray press would
// end it. 繼續玩 comes first, so that it has the focus as the dialog opens.
// Closed any other way, the ladder goes on too.
export const GiveUpButton = ({ onGiveUp }: GiveUpButtonProps) => (
  <Dialog>
    <DialogTrigger render={<Button variant="ghost" />}>睇答案</DialogTrigger>
    <DialogContent showCloseButton={false} className="max-w-sm text-left">
      <DialogHeader>
        <DialogTitle className="text-lg">真係要睇答案？</DialogTitle>
        <DialogDescription>
          睇咗答案，呢題就會結束，唔可以再玩落去。
        </DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" size="lg" />}>
          繼續玩
        </DialogClose>
        <Button
          size="lg"
          onClick={(event) => {
            // The dialog can open with this right under the pointer, so the
            // second press of a double one does not count
            if (event.detail < 2) {
              onGiveUp();
            }
          }}
        >
          睇答案
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);
