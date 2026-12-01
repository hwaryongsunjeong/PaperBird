import type { ReactNode } from 'react';
import { Dialog, DialogContent, DialogTitle } from '../ui/dialog';

export function WorkspaceDialog({
  open,
  onOpenChange,
  title,
  wide = false,
  className,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  wide?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className={
          'max-h-[90dvh] overflow-auto rounded-[18px] p-7 ' +
          (className ?? (wide ? 'sm:max-w-[850px]' : 'sm:max-w-[480px]'))
        }
      >
        <DialogTitle>{title}</DialogTitle>
        <div className="pb-workspace-styles-surface">{children}</div>
      </DialogContent>
    </Dialog>
  );
}
