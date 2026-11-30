'use client';
import { useSession } from '@/components/Session';
import Link from 'next/link';
import {
  ArrowRight,
  FileText,
  Columns3,
  Search,
  ChartNoAxesColumn,
  NotebookPen,
} from 'lucide-react';
import * as c from './page.css';
const features = [
  {
    icon: FileText,
    title: '템플릿 문서',
    detail: '주간 업무와 업데이트 성과를 팀의 양식에 맞춰 기록하세요.',
  },
  {
    icon: Columns3,
    title: '칸반 검토',
    detail:
      '작성부터 검토 요청과 승인까지 보고서의 진행 상태를 확인하는 기능입니다.',
  },
  {
    icon: Search,
    title: 'AI 문서 검색',
    detail:
      '질문으로 확정 보고서를 찾고 답변의 근거가 된 문서를 확인하는 기능입니다.',
  },
  {
    icon: ChartNoAxesColumn,
    title: '게임 리뷰 분석',
    detail:
      'Steam 리뷰에서 게임성, 그래픽, 최적화에 대한 반응을 살펴보는 기능입니다.',
  },
  {
    icon: NotebookPen,
    title: '보고서 자동 작성',
    detail: '업무 메모와 참고 문서로 템플릿에 맞는 초안을 만드는 기능입니다.',
  },
];
function Start({ signedIn }: { signedIn: boolean }) {
  return (
    <Link href={signedIn ? '/app/home' : '/login'} className={c.cta}>
      {signedIn ? '워크스페이스로 이동' : '바로 시작하기'}{' '}
      <ArrowRight size={16} />
    </Link>
  );
}
export function PublicLanding() {
  const session = useSession();
  return <Landing signedIn={!!session.data && !session.error} />;
}
export function Landing({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <>
      <header className={c.nav}>
        <Link href="/" className={c.wordmark}>
          PaperBird
        </Link>
        <Start signedIn={signedIn} />
      </header>
      <main>
        <section className={c.hero}>
          <div>
            <h1 className={c.title}>
              게임 개발팀의
              <br />
              보고서 워크스페이스
            </h1>
            <p className={c.lead}>
              팀의 작업을 보고서에 기록하고, 검토를 마친 문서를 다음 업데이트의
              근거로 활용하세요.
            </p>
          </div>
          <article className={c.paper} aria-label="주간 업무 보고 예시">
            <small>개발 스튜디오　/　주간 업무 보고</small>
            <h2>전투 시스템 주간 보고</h2>
            <h3>이번 주 작업</h3>
            <p>테스트 빌드에서 회피 입력과 피격 반응을 점검했습니다.</p>
            <h3>다음 빌드 검토 항목</h3>
            <p>□　보스 전투의 입력 응답 시간 측정</p>
            <p>□　플레이테스트 피드백 반영</p>
          </article>
        </section>
        <section className={c.section}>
          <h2>보고서 작성과 활용</h2>
          <div className={c.grid}>
            {features.map(({ icon: Icon, title, detail }, i) => (
              <article key={title} className={c.card}>
                <Icon size={23} />
                <h3>{title}</h3>
                <p>{detail}</p>
                {i > 0 && <small>준비 중</small>}
              </article>
            ))}
          </div>
          <Start signedIn={signedIn} />
        </section>
      </main>
      <footer className={c.footer}>PaperBird</footer>
    </>
  );
}
