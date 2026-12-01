import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

import Image from 'next/image';
export function Layout({ className, ...props }: ComponentProps<'main'>) {
  return (
    <main
      {...props}
      className={cn('pb-components-auth-layout-layout', className)}
    />
  );
}
export function Panel({ className, ...props }: ComponentProps<'aside'>) {
  return (
    <aside
      {...props}
      className={cn('pb-components-auth-layout-panel', className)}
    />
  );
}
export function Right({ className, ...props }: ComponentProps<'section'>) {
  return (
    <section
      {...props}
      className={cn('pb-components-auth-layout-right', className)}
    />
  );
}
export function Brand() {
  return (
    <strong>
      <Image src="/images/bird-emblem.webp" width={36} height={24} alt="" />
      PaperBird
    </strong>
  );
}
