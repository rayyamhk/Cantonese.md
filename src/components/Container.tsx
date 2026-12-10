import { cn } from '@/shared/lib/utils';

type ContainerProps = {
  children: React.ReactNode;
  className?: string;
  id?: string;
};

export const Container = ({ children, className, id }: ContainerProps) => {
  return (
    <div id={id} className={cn('mx-auto max-w-6xl px-6', className)}>
      {children}
    </div>
  );
};
