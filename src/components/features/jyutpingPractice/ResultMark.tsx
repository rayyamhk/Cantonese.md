import { IconCheck, IconX } from '@tabler/icons-react';
import type { ComponentProps } from 'react';

// A tick or a cross, so that colour is not the only sign
export const ResultMark = ({
  isRight,
  ...props
}: { isRight: boolean } & ComponentProps<typeof IconCheck>) =>
  isRight ? (
    <IconCheck data-mark="right" {...props} />
  ) : (
    <IconX data-mark="wrong" {...props} />
  );
