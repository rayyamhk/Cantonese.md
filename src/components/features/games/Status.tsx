import type { ReactNode } from 'react';

// Read out by screen readers whenever it changes
export const Status = ({ children }: { children: ReactNode }) => (
  <p role="status" className="sr-only">
    {children}
  </p>
);
