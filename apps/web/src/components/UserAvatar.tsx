import { Avatar, AvatarFallback } from './ui/avatar';
import { cn } from '@/lib/utils';
const names = ['이', '정', '김', '안', '박', '라'];
const colors = ['lee', 'jeong', 'kim', 'an', 'park', 'ra'];
export function UserAvatar({
  name,
  size = 'list',
  online = false,
}: {
  name: string;
  size?: 'list' | 'profile' | 'group';
  online?: boolean;
}) {
  const initial = Array.from(name.trim())[0] || '?';
  const index = names.indexOf(initial);
  const color =
    colors[index >= 0 ? index : (initial.codePointAt(0) ?? 0) % colors.length];
  return (
    <Avatar
      aria-hidden="true"
      className={cn(
        'inline-flex aspect-square flex-none overflow-visible align-middle',
        size === 'profile' ? 'size-9' : size === 'group' ? 'size-6' : 'size-7',
      )}
    >
      <AvatarFallback
        style={{ backgroundColor: 'var(--pb-avatar-' + color + ')' }}
        className="text-xs font-semibold text-white"
      >
        {initial}
      </AvatarFallback>
      {online && (
        <span className="absolute right-0 bottom-0 size-2.5 rounded-full border-2 border-solid border-[var(--pb-surface-rail)] bg-[var(--pb-success)]" />
      )}
    </Avatar>
  );
}
