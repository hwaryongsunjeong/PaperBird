'use client';
import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCheck,
  CircleDashed,
  Clock3,
  Ellipsis,
  FileText,
  Plus,
  Search,
  Undo2,
} from 'lucide-react';
import { Workspace } from './UI';
import { useBoardDocuments } from './documentCatalog';
import { useDocument, transition, destinations } from './useDocument';
import { documents } from '../home/sample';
import { UserAvatar } from '../UserAvatar';
import { useStored } from './useStored';
import { initialReviewMembers, type ReviewMember } from './reviewMembers';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Input } from '../ui/input';
import { ScrollArea } from '../ui/scroll-area';
import { Separator } from '../ui/separator';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '../ui/dialog';

const lanes = [
  {
    status: '작성한 문서',
    icon: CircleDashed,
    tone: 'text-[var(--pb-draft-fg)]',
  },
  { status: '검토대기', icon: Clock3, tone: 'text-[var(--pb-review-fg)]' },
  { status: '확정', icon: CheckCheck, tone: 'text-[var(--pb-approved-fg)]' },
  { status: '반려', icon: Undo2, tone: 'text-[var(--pb-rejected-fg)]' },
] as const;
type Move = { id: string; target: string };
function MoveDialog({
  space,
  move,
  close,
}: {
  space: string;
  move: Move;
  close: () => void;
}) {
  const [doc, save] = useDocument(space, move.id);
  const [members] = useStored<ReviewMember[]>(
    `/spaces/${encodeURIComponent(space)}/members`,
    initialReviewMembers,
  );
  const reviewers = members.filter((member) => member.role === '팀장');
  const [reason, setReason] = useState(''),
    [reviewer, setReviewer] = useState(doc.reviewer),
    [error, setError] = useState('');
  const review = move.target === '검토대기',
    reject = move.target === '반려';
  const validReviewer = reviewers.some((member) => member.name === reviewer);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent
        className="max-h-[90dvh] overflow-y-auto [overflow-wrap:anywhere]"
        onPointerDownOutside={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          const card = document.querySelector(
            '[data-doc-id="' + CSS.escape(move.id) + '"]',
          );
          (
            card?.querySelector<HTMLElement>('button') ??
            card?.querySelector<HTMLElement>('a')
          )?.focus();
        }}
      >
        <DialogTitle>{review ? '검토 요청' : move.target}</DialogTitle>
        <DialogDescription>{doc.title.trim() || '제목 없음'}</DialogDescription>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (review && !validReviewer) {
              setError('현재 팀장 중에서 리뷰어를 다시 선택해 주세요.');
              return;
            }
            const next = transition(doc, move.target, reviewer, reason);
            if (!next) {
              setError('문서 상태와 입력값을 다시 확인해 주세요.');
              return;
            }
            if (!save(next)) {
              setError('저장 공간을 확인한 뒤 다시 시도해 주세요.');
              return;
            }
            close();
          }}
        >
          {review && (
            <label className="grid gap-2">
              리뷰어
              <select
                required
                value={reviewer}
                onChange={(e) => setReviewer(e.target.value)}
                className="h-11 rounded-xl border border-solid border-border px-3"
              >
                <option value="">팀장을 선택해 주세요</option>
                {reviewer &&
                  !reviewers.some((member) => member.name === reviewer) && (
                    <option value={reviewer} disabled>
                      {reviewer} (현재 선택 불가)
                    </option>
                  )}
                {reviewers.map((member) => (
                  <option key={member.name} value={member.name}>
                    {member.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {reject && (
            <label className="grid gap-2">
              반려 사유
              <textarea
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="min-h-24 rounded-xl border border-solid border-border p-3"
              />
            </label>
          )}
          {error && <p role="alert">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close}>
              취소
            </Button>
            <Button
              type="submit"
              disabled={
                (review && !validReviewer) || (reject && !reason.trim())
              }
            >
              {review ? '검토 요청' : move.target}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
export function Board({ space, base }: { space: string; base: string }) {
  const docs = useBoardDocuments(space);
  const [query, search] = useState(''),
    [move, setMove] = useState<Move | null>(null),
    [drag, setDrag] = useState(''),
    [over, setOver] = useState('');
  const dragging = docs.find((d) => d.id === drag);
  return (
    <Workspace title="문서 보드" space={space}>
      <div className="my-4 flex flex-wrap items-center justify-between gap-3">
        <label className="relative block w-full max-w-72">
          <Search
            aria-hidden
            className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            aria-label="보드 문서 검색"
            placeholder="문서 검색"
            value={query}
            onChange={(e) => search(e.target.value)}
            className="h-10 pl-9"
          />
        </label>
        <Button asChild>
          <Link href={base + '/docs/new/edit'}>
            <Plus />
            문서 작성
          </Link>
        </Button>
      </div>
      <Separator className="mb-5" />
      <ScrollArea direction="horizontal" className="max-w-full pb-4">
        <div
          className="grid min-w-[960px] grid-cols-4 items-stretch gap-4"
          aria-label="문서 칸반"
        >
          {lanes.map(({ status, icon: Icon, tone }) => {
            const cards = docs.filter(
              (d) =>
                d.status === status &&
                (d.title.trim() || '제목 없음')
                  .toLocaleLowerCase()
                  .includes(query.trim().toLocaleLowerCase()),
            );
            const allowed =
              dragging && destinations(dragging.status).includes(status);
            return (
              <section
                key={status}
                aria-label={status}
                data-lane={status}
                className={
                  'min-h-[55vh] rounded-xl bg-muted p-3 ' +
                  (allowed && over === status ? 'ring-2 ring-primary' : '')
                }
                onDragOver={(e) => {
                  if (allowed) {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    setOver(status);
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (allowed) setMove({ id: drag, target: status });
                  setDrag('');
                  setOver('');
                }}
              >
                <header className="mb-3 flex items-center gap-2 px-1 py-2">
                  <Icon className={'size-4 ' + tone} />
                  <h2 className="m-0 text-[var(--pb-font-15)] font-bold">
                    {status}
                  </h2>
                  <Badge
                    variant="secondary"
                    className="rounded-full bg-background tabular-nums"
                  >
                    {cards.length}
                  </Badge>
                </header>
                <div className="grid gap-2">
                  {cards.map((doc) => {
                    const seed = documents.find((row) => row[0] === doc.id);
                    const next = destinations(status);
                    const title = doc.title.trim() || '제목 없음';
                    return (
                      <Card
                        key={doc.id}
                        data-doc-id={doc.id}
                        draggable={!!next.length}
                        onDragStart={(e) => {
                          setDrag(doc.id);
                          e.dataTransfer.setData('text/plain', doc.id);
                          e.dataTransfer.effectAllowed = 'move';
                        }}
                        onDragEnd={() => {
                          setDrag('');
                          setOver('');
                        }}
                        className="relative gap-3 rounded-xl border border-solid border-border bg-background p-3 shadow-none hover:border-[var(--pb-text-disabled)]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            aria-label={title + ' ' + doc.status}
                            className={
                              'min-w-0 grow text-sm font-semibold [overflow-wrap:anywhere] no-underline hover:underline' +
                              (doc.title.trim() ? '' : ' min-h-11')
                            }
                            href={
                              base +
                              '/docs/' +
                              encodeURIComponent(doc.id) +
                              (status === '작성한 문서' ? '/edit' : '')
                            }
                          >
                            {title}
                          </Link>
                          {!!next.length && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon-xs"
                                  aria-label={title + ' 상태 변경'}
                                >
                                  <Ellipsis />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent>
                                {next.map((target) => (
                                  <DropdownMenuItem
                                    key={target}
                                    onSelect={() =>
                                      setMove({ id: doc.id, target })
                                    }
                                  >
                                    <ArrowRight />
                                    {target === '검토대기'
                                      ? '검토 요청'
                                      : target}
                                  </DropdownMenuItem>
                                ))}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <Badge
                            variant="outline"
                            className="gap-1 rounded-md font-medium"
                          >
                            <FileText className="size-3" />
                            {seed?.[3] || '문서'}
                          </Badge>
                          <UserAvatar name={seed?.[7] || '이'} size="group" />
                        </div>
                      </Card>
                    );
                  })}
                  {!cards.length && (
                    <p className="rounded-lg border border-dashed border-border py-5 text-center text-xs text-muted-foreground">
                      {query ? '검색 결과가 없어요' : '문서가 없어요'}
                    </p>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </ScrollArea>
      {move && (
        <MoveDialog space={space} move={move} close={() => setMove(null)} />
      )}
    </Workspace>
  );
}
