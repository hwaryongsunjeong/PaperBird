'use client';
import { useProduct } from '@/features/workspace/model/ProductProvider';
import Link from 'next/link';
import { useState } from 'react';
import { Bell } from 'lucide-react';
import { AppFrame, Initial } from '@/features/home/components/AppFrame';
import { Button } from '@/components/ui/button';
import { useStored } from '@/features/workspace/model/useStored';
import { documents } from '@/features/home/model/sample';
import { boardReference } from '@/features/board/model/boardReference';
import { useHomeSpaces } from '@/features/home/model/useHomeSpaces';
import { SpaceFolders } from '@/features/home/components/SpaceFolders';
import { MonthCalendar } from '@/features/home/components/MonthCalendar';
import { OmokSpaceDialog } from '@/features/home/components/OmokSpaceDialog';
import '@/styles/home-v3.css';
export type HomeState = 'default' | 'empty' | 'no-report';
export function Dashboard({
  sample = false,
  state = 'default',
}: {
  sample?: boolean;
  state?: HomeState;
}) {
  const product = useProduct();
  const spaces = useHomeSpaces(sample, sample && state === 'empty');
  const [profile] = useStored('profile', {
    name: '이승열',
    email: 'seungyeol@raongames.io',
  });
  const [picker, setPicker] = useState(false);
  const allDocuments = spaces.flatMap((space) =>
    space.docs.map((doc) => ({ ...doc, space })),
  );
  const previewOrder = [
    '11월 4주차 주간 보고',
    '블록 이벤트 밸런스 개선안',
    '겨울 업데이트 성과 보고',
    '서버 점검 공지 개선 보고',
    '몬스터 디펜스 주간 회의록',
  ];
  const recent = (
    sample
      ? [...allDocuments].sort((a, b) => {
          const ai = previewOrder.indexOf(a.id),
            bi = previewOrder.indexOf(b.id);
          return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi);
        })
      : allDocuments
  ).slice(0, 5);
  const base = '/spaces/' + (spaces[0]?.id || 'local');
  return (
    <AppFrame spaces={spaces} base={base} sample={sample} home>
      <div className="homeV3">
        <h1>
          어서오세요, {product?.account.user?.name || profile.name || '이승열'}
          님
        </h1>
        <SpaceFolders spaces={spaces} sample={sample} />
        <div className="homeV3Columns">
          <section className="homeV3Recent">
            <h2>최근 문서</h2>
            {recent.length ? (
              <div>
                {recent.map((doc) => {
                  const meta = documents.find((d) => d[0] === doc.id);
                  const reference = boardReference[doc.id];
                  return (
                    <Link
                      key={doc.space.id + '/' + doc.id}
                      href={
                        '/spaces/' +
                        doc.space.id +
                        '/docs/' +
                        encodeURIComponent(doc.id) +
                        (doc.status === '작성한 문서' ? '/edit' : '')
                      }
                    >
                      <b>{doc.title || '제목 없음'}</b>
                      <span
                        className={
                          'homeV3Label ' +
                          (meta?.[4] || reference?.tone || 'daily')
                        }
                      >
                        {meta?.[3] || reference?.label || '문서'}
                      </span>
                      <span className={'homeV3Status status-' + doc.status}>
                        {doc.status === '작성한 문서' ? '작성 중' : doc.status}
                      </span>
                      <Initial
                        name={doc.space.name}
                        color={doc.space.color}
                        avatar={doc.space.avatar}
                        small
                      />
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="homeV3Empty">
                <span className="omokAvatar" />
                <h3>문서를 작성해 보러 가요!</h3>
                <p>
                  템플릿을 고르거나 오목이에게 말만 해도
                  <br />첫 보고서가 금방 만들어져요.
                </p>
                <div>
                  {spaces.length > 0 && (
                    <Button asChild variant="outline">
                      <Link
                        href={
                          product && !product.spaces.length
                            ? '/spaces/new'
                            : base + '/templates'
                        }
                      >
                        템플릿 둘러보기
                      </Link>
                    </Button>
                  )}
                  <Button onClick={() => setPicker(true)}>
                    오목이에게 요청하기
                  </Button>
                </div>
              </div>
            )}
          </section>
          <MonthCalendar sample={sample} />
        </div>
        <section className="homeV3Quick">
          <button className="request" onClick={() => setPicker(true)}>
            <small>AI 작성</small>
            <h2>오목이에게 요청하기</h2>
            <p>쓰고 싶은 내용을 말하면 초안을 만들어 줘요</p>
          </button>
          <Link className="guide" href="/guide">
            <small>가이드</small>
            <h2>사용법 알아보기</h2>
            <p>처음이라면 3분 가이드부터 읽어 보세요</p>
          </Link>
          <Link className="updates" href="/notifications">
            <span>
              <Bell size={22} />
            </span>
            <div>
              <h2>팀 소식 확인하기</h2>
              <p>검토 요청과 문서의 새 소식을 모아 봐요</p>
            </div>
          </Link>
        </section>
      </div>
      <OmokSpaceDialog
        open={picker}
        close={() => setPicker(false)}
        spaces={spaces}
      />
    </AppFrame>
  );
}
