'use client';
import { useReadReports } from './useReadReports';
import { WorkspaceDialog } from './WorkspaceDialog';
import { Button } from '../ui/button';
import { downloadReport } from './reportPdf';
import { sampleName, sampleIds, reactions } from '../home/sample';
import Link from 'next/link';
import { useState } from 'react';
import { deliveredDocs } from './fixtures';
import { Workspace, Field, Tabs } from './UI';
const weeks = [4, 3, 2, 1];
const aspects = [
  '최적화',
  '버그 · 안정성',
  '결제 · BM',
  '밸런스',
  '조작감',
  '그래픽 · 연출',
];
const negativeShares = [
  [44, 42, 35, 22, 13, 7],
  [36, 38, 30, 24, 13, 8],
  [30, 33, 24, 21, 15, 10],
  [28, 31, 26, 23, 16, 9],
];

import { WeeklyTrend, SentimentBars } from './ReportCharts';
export function Reports({
  base,
  space,
  id,
  params,
}: {
  base: string;
  space: string;
  id?: string;
  params: Record<string, string>;
}) {
  const read = useReadReports(space, id && id !== 'compare' ? id : undefined);
  const reaction = reactions[sampleIds.indexOf(space)];
  const current = reaction?.score ?? 82;
  const scores = [
    current,
    current - (reaction?.change ?? -4),
    current + 5,
    current + 2,
  ];
  const counts = [
    space === 'demo'
      ? 312
      : Number((reaction?.reviews ?? '312').replaceAll(',', '')),
    284,
    301,
    240,
  ];
  const [exportState, setExportState] = useState<'idle' | 'busy' | 'error'>(
    'idle',
  );
  const list = base + '/reports',
    compare = id === 'compare',
    week = Math.max(1, Math.min(4, Number(id?.replace('week', '')) || 4)),
    pos = 4 - week;
  const recommendations = counts.map((count, i) =>
    Math.round((count * scores[i]) / 100),
  );
  const negatives = counts.map((count, i) => count - recommendations[i]);
  const negativeChange = negatives[pos] - (negatives[pos + 1] ?? 67);
  const metrics = [
    [
      '추천 비율',
      scores[pos] + '%',
      '지난주 ' + (scores[pos + 1] ?? 72) + '% → 이번 주 ' + scores[pos] + '%',
    ],
    [
      '리뷰 수',
      counts[pos] + '건',
      '추천 ' + recommendations[pos] + ' · 비추천 ' + negatives[pos],
    ],
    [
      '지난주 대비 비추천',
      (negativeChange >= 0 ? '+' : '') + negativeChange + '건',
      '최적화 · 결제 언급이 대부분',
    ],
  ];
  const [picked, setPicked] = useState<number[]>([]),
    [a, A] = useState(weeks.includes(Number(params.a)) ? Number(params.a) : 4),
    [b, B] = useState(weeks.includes(Number(params.b)) ? Number(params.b) : 3),
    [include, setInclude] = useState([
      '주요 지표',
      '주간 추이',
      '속성별 반응',
      '대표 리뷰',
    ]),
    [orientation, setOrientation] = useState('세로');
  const [filter, setFilter] = useState('전체'),
    [query, setQuery] = useState('');
  const allRows = weeks.flatMap((w, i) => [
    {
      title: '11월 ' + w + '주 유저 반응 보고서',
      type: '유저 반응',
      date: '11/' + (w * 7 - 1) + ' 18:00',
      author: '자동 생성',
      url: list + '/week' + w,
      week: w,
      unread: i < 2 && !read.includes('week' + w),
    },
    {
      ...deliveredDocs[i],
      type: '확정 문서',
      url: base + '/docs/' + encodeURIComponent(deliveredDocs[i].title),
      week: 0,
      unread: i === 0 && !read.includes('docs/' + deliveredDocs[i].title),
    },
  ]);
  const rows = allRows.filter(
    (row) =>
      (filter === '전체' ||
        filter === row.type ||
        (filter === '안 읽음' && row.unread)) &&
      row.title.includes(query),
  );
  const largestIncrease = aspects
    .map((label, i) => ({
      label,
      change: negativeShares[4 - a][i] - negativeShares[4 - b][i],
    }))
    .sort((x, y) => y.change - x.change)[0];
  const [dialogOpen, setDialogOpen] = useState(params.export === '1');
  const weekSelect = (value: number, change: (n: number) => void) => (
    <select value={value} onChange={(e) => change(Number(e.target.value))}>
      {weeks.map((w) => (
        <option key={w} value={w}>
          11월 {w}주
        </option>
      ))}
    </select>
  );
  return (
    <Workspace
      space={space}
      title={
        compare
          ? '주차 비교'
          : id
            ? '11월 ' + week + '주 유저 반응 보고서'
            : '전달받은 보고서'
      }
    >
      {!id ? (
        <>
          <p className="viewSubtitle">
            새로 전달된 보고서 {allRows.filter((row) => row.unread).length}건 ·
            유저 반응 보고서는 매주 금요일 18:00에 도착해요
          </p>
          <div className="reportFilters">
            <Tabs
              items={['전체', '안 읽음', '유저 반응', '확정 문서']}
              value={filter}
              onChange={setFilter}
            />
            <input
              type="search"
              aria-label="제목 검색"
              placeholder="제목 검색"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />

            <Link
              aria-disabled={picked.length !== 2}
              className="button"
              href={
                picked.length === 2
                  ? list + '/compare?a=' + picked[0] + '&b=' + picked[1]
                  : '#'
              }
              onClick={(e) => {
                if (picked.length !== 2) e.preventDefault();
              }}
            >
              선택한 주차 비교 ({picked.length}/2)
            </Link>
          </div>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {[
                    '선택',
                    '제목',
                    '유형',
                    '스페이스',
                    '전달',
                    '전달 시각',
                    '핵심 지표',
                  ].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ title, type, date, author, url, week: w }) => (
                  <tr key={url}>
                    <td>
                      {w > 0 && (
                        <input
                          type="checkbox"
                          aria-label={w + '주 선택'}
                          checked={picked.includes(w)}
                          disabled={picked.length === 2 && !picked.includes(w)}
                          onChange={(e) =>
                            setPicked(
                              e.target.checked
                                ? [...picked, w]
                                : picked.filter((n) => n !== w),
                            )
                          }
                        />
                      )}
                    </td>
                    <td>
                      <Link href={url}>{title}</Link>
                    </td>
                    <td>
                      <span className="chip">{type}</span>
                    </td>
                    <td>{sampleName(space)}</td>
                    <td>{author}</td>
                    <td>{date}</td>
                    <td>{w ? '추천 ' + scores[4 - w] + '%' : '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="reportFoot">
            {rows.length
              ? '나중에 합류한 구성원도 지난 유저 반응 보고서를 볼 수 있어요.'
              : '검색 결과가 없어요.'}
          </p>
        </>
      ) : compare ? (
        <>
          <div className="toolbar">
            <Field name="기준 주차">{weekSelect(a, A)}</Field>
            <Field name="비교 주차">{weekSelect(b, B)}</Field>
          </div>
          <div className="comparison">
            {a === b ? (
              <p>서로 다른 두 주를 선택해 주세요.</p>
            ) : (
              <section className="panel">
                <h2>핵심 지표 비교</h2>
                <table>
                  <thead>
                    <tr>
                      <th>지표</th>
                      <th>{a}주</th>
                      <th>{b}주</th>
                      <th>차이</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ['추천 비율', scores[4 - a], scores[4 - b], '%'],
                      ['리뷰 수', counts[4 - a], counts[4 - b], '건'],
                      [
                        '추천',
                        recommendations[4 - a],
                        recommendations[4 - b],
                        '건',
                      ],
                      [
                        '비추천',
                        Math.round(
                          (counts[4 - a] * (100 - scores[4 - a])) / 100,
                        ),
                        Math.round(
                          (counts[4 - b] * (100 - scores[4 - b])) / 100,
                        ),
                        '건',
                      ],
                    ].map(([n, x, y, u]) => (
                      <tr key={n}>
                        <th>{n}</th>
                        <td>
                          {x}
                          {u}
                        </td>
                        <td>
                          {y}
                          {u}
                        </td>
                        <td>
                          {Number(x) - Number(y)}
                          {u === '%' ? '%p' : u}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}
            {a !== b && (
              <section className="panel">
                <h2>속성별 부정 비율</h2>
                {aspects.map((label, i) => (
                  <div key={label} style={{ margin: '16px 0' }}>
                    <b>{label}</b>
                    {[a, b].map((w, j) => {
                      const amount = negativeShares[4 - w][i];
                      return (
                        <div
                          key={w}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                          }}
                        >
                          <small>{w}주</small>
                          <span
                            style={{
                              height: 6,
                              background: j ? '#d4d4d8' : '#da9276',
                              width: amount * 1.8 + '%',
                            }}
                          />
                          <small>{amount}%</small>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </section>
            )}
          </div>
          <div className="comparisonSummary">
            {a !== b && (
              <p>
                가장 늘어난 불만
                <br />
                <b>
                  {largestIncrease.change > 0
                    ? largestIncrease.label +
                      ' +' +
                      largestIncrease.change +
                      '%p'
                    : '증가한 항목 없음'}
                </b>
              </p>
            )}
            <Link href={list}>보고서 목록</Link>
          </div>
        </>
      ) : (
        <>
          <p className="viewSubtitle">
            {sampleName(space)} · 11월 {week}주 수집 · 금요일 18:00 생성 ·
            스페이스 전원에게 전달
          </p>
          <div className="actions reportActions">
            <Link
              className="button"
              href={list + '/compare?a=' + week + '&b=' + (week === 4 ? 3 : 4)}
            >
              주차 비교
            </Link>
            <Button variant="outline" onClick={() => setDialogOpen(true)}>
              PDF 내보내기
            </Button>
          </div>
          <div className="report-grid" data-print="주요 지표">
            {metrics.map(([label, value, note]) => (
              <article className="panel" key={label}>
                <small>{label}</small>
                <h2>{value}</h2>
                <small>{note}</small>
              </article>
            ))}
          </div>
          <div className="reportCharts">
            <section className="panel" data-print="주간 추이">
              <WeeklyTrend scores={scores} />
            </section>
            <section className="panel" data-print="속성별 반응">
              <SentimentBars values={reaction?.values ?? [78, 71, 38, 31]} />
            </section>
          </div>
          <div className="report-grid" data-print="대표 리뷰">
            <section className="panel">
              <h2>대표 긍정 리뷰</h2>
              <p>
                “퍼즐 맞추는 손맛이 확실히 좋아졌어요. 겨울 이벤트 연출이 예뻐서
                계속 하게 돼요.”
              </p>
            </section>
            <section className="panel">
              <h2>대표 부정 리뷰</h2>
              <p>
                “업데이트 뒤로 로딩이 너무 길어졌고 결제한 아이템도 늦게
                들어와요.”
              </p>
              <small>플레이 18시간 · 도움이 돼요 96</small>
            </section>
            <section className="panel">
              <h2>급상승 부정 속성</h2>
              {[
                ['로딩 시간', 14, 33],
                ['결제 오류', 9, 22],
                ['접속 끊김', 11, 19],
              ].map(([label, previous, next]) => (
                <div key={label} style={{ margin: '12px 0' }}>
                  <small>
                    {label}　{previous} → {next}건
                  </small>
                  {[previous, next].map((v, i) => (
                    <span
                      key={i}
                      style={{
                        display: 'block',
                        height: 5,
                        margin: '3px 0',
                        width: Number(v) * 2.6 + '%',
                        background: i ? '#df9674' : '#d4d4d8',
                      }}
                    />
                  ))}
                </div>
              ))}
            </section>
          </div>
          <WorkspaceDialog
            title="PDF로 내보내기"
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            wide
          >
            <small>11월 {week}주 유저 반응 보고서</small>
            <div className="exportGrid">
              <div>
                <h3>포함할 항목</h3>
                {['주요 지표', '주간 추이', '속성별 반응', '대표 리뷰'].map(
                  (x) => (
                    <p key={x}>
                      <label>
                        <input
                          type="checkbox"
                          checked={include.includes(x)}
                          onChange={(e) =>
                            setInclude(
                              e.target.checked
                                ? [...include, x]
                                : include.filter((n) => n !== x),
                            )
                          }
                        />
                        {x}
                      </label>
                    </p>
                  ),
                )}
                <Field name="용지 방향">
                  <select
                    value={orientation}
                    onChange={(e) => setOrientation(e.target.value)}
                  >
                    <option>세로</option>
                    <option>가로</option>
                  </select>
                </Field>
                <p>파일 이름</p>
                <small>
                  {sampleName(space)} 11월 {week}주 보고서.pdf
                </small>
              </div>
              <aside className="printPreview" aria-label="선택한 섹션 미리보기">
                <div
                  style={{
                    aspectRatio: orientation === '가로' ? '1.414' : '0.707',
                  }}
                >
                  <b>유저 반응 보고서</b>
                  {include.includes('주간 추이') && (
                    <div className="miniChart" aria-hidden>
                      {scores
                        .slice()
                        .reverse()
                        .map((score, i) => (
                          <i key={i} style={{ height: score + '%' }} />
                        ))}
                    </div>
                  )}
                  {include.map((section) => (
                    <p key={section}>{section}</p>
                  ))}
                </div>
              </aside>
            </div>
            <div className="actions">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                취소
              </Button>
              <Button
                variant="outline"
                disabled={!include.length || exportState === 'busy'}
                onClick={async () => {
                  setExportState('busy');
                  try {
                    const sections = Array.from(
                      document.querySelectorAll<HTMLElement>('[data-print]'),
                    ).filter((section) =>
                      include.includes(section.dataset.print || ''),
                    );
                    await downloadReport(
                      sampleName(space) + ' 11월 ' + week + '주 보고서',
                      orientation === '가로',
                      sections,
                    );
                    setExportState('idle');
                    setDialogOpen(false);
                  } catch {
                    setExportState('error');
                  }
                }}
              >
                {exportState === 'busy'
                  ? '생성 중…'
                  : exportState === 'error'
                    ? '다시 시도'
                    : '내보내기'}
              </Button>
            </div>
            {exportState === 'error' && (
              <p role="alert">PDF를 생성하지 못했어요. 다시 시도해 주세요.</p>
            )}
          </WorkspaceDialog>
          <style>
            {'@media print{@page{size:A4 ' +
              (orientation === '가로' ? 'landscape' : 'portrait') +
              '}' +
              ['주요 지표', '주간 추이', '속성별 반응', '대표 리뷰']
                .filter((x) => !include.includes(x))
                .map((x) => '[data-print="' + x + '"]{display:none!important}')
                .join('') +
              '}'}
          </style>
        </>
      )}
    </Workspace>
  );
}
