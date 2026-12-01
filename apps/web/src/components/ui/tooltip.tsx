'use client';

import * as React from 'react';
import { Tooltip as Primitive } from 'radix-ui';
import { cn } from '@/lib/utils';

export function Tooltip({
  children,
  ...props
}: React.ComponentProps<typeof Primitive.Root>) {
  return (
    <Primitive.Provider delayDuration={0}>
      <Primitive.Root {...props}>{children}</Primitive.Root>
    </Primitive.Provider>
  );
}
export const TooltipTrigger = Primitive.Trigger;
export function TooltipContent({
  className,
  sideOffset = 8,
  ...props
}: React.ComponentProps<typeof Primitive.Content>) {
  return (
    <Primitive.Portal>
      <Primitive.Content
        sideOffset={sideOffset}
        className={cn(
          'z-[100] max-w-64 rounded-lg bg-[#18181B] px-3 py-2 text-xs leading-relaxed text-white shadow-sm animate-in fade-in-0 duration-100',
          className,
        )}
        {...props}
      />
    </Primitive.Portal>
  );
}
