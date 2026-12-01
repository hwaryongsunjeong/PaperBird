import type { ReactNode } from 'react';
import { Dialog, DialogContent, DialogTitle } from '../ui/dialog';

export function WorkspaceDialog({
  open,
  onOpenChange,
  title,
  wide = false,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className={
          wide
            ? 'max-h-[90dvh] overflow-auto sm:max-w-[850px]'
            : 'max-h-[90dvh] overflow-auto sm:max-w-[480px]'
        }
      >
        <DialogTitle>{title}</DialogTitle>
        <div className="pb-workspace-styles-surface">{children}</div>
      </DialogContent>
    </Dialog>
  );
}
