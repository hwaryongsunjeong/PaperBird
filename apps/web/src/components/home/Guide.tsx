'use client';
import Link from 'next/link';
import { AppFrame } from './AppFrame';
import { useHomeSpaces } from './useHomeSpaces';
export function Guide() {
  const spaces = useHomeSpaces();
  const base = '/spaces/' + (spaces[0]?.id || 'local');
  return (
    <AppFrame spaces={spaces} base={base}>
      <article className="mx-auto max-w-3xl py-8">
        <p className="text-sm text-muted-foreground">PaperBird 시작 가이드</p>
        <h1 className="mt-3 mb-8 text-3xl font-bold">
          첫 문서부터 함께 검토하기까지
        </h1>
        {[
          [
            '01',
            '우리 팀의 스페이스 만들기',
            '프로젝트별로 스페이스를 만들고 필요한 사람을 초대하세요. 게임 연결은 선택 사항이에요.',
            '/spaces/new',
            '스페이스 만들기',
          ],
          [
            '02',
            '양식으로 문서 시작하기',
            '템플릿을 고르고 내 업무에 맞게 내용을 채우세요. 필요한 표·체크리스트는 블록에서 추가할 수 있어요.',
            spaces.length ? base + '/templates' : '/spaces/new',
            '문서 준비하기',
          ],
          [
            '03',
            '리뷰어에게 검토 요청하기',
            '문서를 저장한 뒤 리뷰어를 지정하고 검토를 요청하세요. 보드에서 진행 상태를 확인할 수 있어요.',
            spaces.length ? base + '/board' : '/spaces/new',
            '보드 준비하기',
          ],
        ].map(([n, title, body, href, label]) => (
          <section key={n} className="mb-5 rounded-2xl border p-6">
            <small className="text-[#7a1f2e]">{n}</small>
            <h2 className="my-3 text-xl font-semibold">{title}</h2>
            <p className="mb-5 text-sm leading-7 text-muted-foreground">
              {body}
            </p>
            <Link className="font-semibold text-[#7a1f2e]" href={href}>
              {label} →
            </Link>
          </section>
        ))}
      </article>
    </AppFrame>
  );
}
