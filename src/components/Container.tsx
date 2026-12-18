import { cn } from '@/lib/utils';

type ContainerProps = {
  children: React.ReactNode;
  className?: string;
  id?: string;
  ref?: React.Ref<HTMLDivElement>;
};

export const Container = ({ children, className, id, ref }: ContainerProps) => {
  return (
    <div ref={ref} id={id} className={cn('mx-auto max-w-6xl px-6', className)}>
      {children}
    </div>
  );
};
