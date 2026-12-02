'use client';
import { WorkspaceDialog } from './WorkspaceDialog';
import { Button } from '../ui/button';
import { downloadReport } from './reportPdf';
import { sampleName, sampleIds, reactions } from '../home/sample';
import Link from 'next/link';
import { useState } from 'react';
import { Workspace, Field } from './UI';
const weeks = [4, 3, 2, 1];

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
  const reaction = reactions[sampleIds.indexOf(space)];
  const current = reaction?.score ?? 82;
  const scores = [
    current,
    current - (reaction?.change ?? -4),
    current - 3,
    current - 8,
  ];
  const counts = [
    space === 'demo'
      ? 312
      : Number((reaction?.reviews ?? '312').replaceAll(',', '')),
    284,
    267,
    240,
  ];
  const [exportState, setExportState] = useState<'idle' | 'busy' | 'error'>(
    'idle',
  );
  const list = base + '/reports',
    compare = id === 'compare',
    week = Math.max(1, Math.min(4, Number(id?.replace('week', '')) || 4)),
    pos = 4 - week;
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
          <div className="actions">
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
                  {['선택', '보고서', '스페이스', '생성일', '상태'].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {weeks.map((w) => (
                  <tr key={w}>
                    <td>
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
                    </td>
                    <td>
                      <Link href={list + '/week' + w}>
                        {sampleName(space)} 유저 반응 · 11월 {w}주
                      </Link>
                    </td>
                    <td>{sampleName(space)}</td>
                    <td>11/{w * 7 - 1}</td>
                    <td>{w === 4 ? '새 보고서' : '전달 완료'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
                <h2>속성별 반응 비교</h2>
                {['콘텐츠', '그래픽', '최적화', '버그'].map((label, i) => (
                  <div key={label} style={{ margin: '16px 0' }}>
                    <b>{label}</b>
                    {[a, b].map((w, j) => {
                      const amount = Math.min(
                        100,
                        (reaction?.values[i] ?? 50) + (4 - w) * 2,
                      );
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
                              background: j ? '#da9276' : '#94bfb5',
                              width: amount * 0.78 + '%',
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
          <Link href={list}>보고서 목록</Link>
        </>
      ) : (
        <>
          <div className="actions">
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
            {[
              ['추천 비율', scores[pos] + '%'],
              ['리뷰 수', counts[pos] + '건'],
              ['지난주 대비', scores[pos] - (scores[pos + 1] ?? 72) + '%p'],
            ].map(([n, v]) => (
              <article className="panel" key={n}>
                <small>{n}</small>
                <h2>{v}</h2>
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
              <p>“업데이트 이후 콘텐츠가 풍부해졌어요.”</p>
            </section>
            <section className="panel">
              <h2>대표 부정 리뷰</h2>
              <p>“업데이트 뒤로 로딩이 너무 길어졌고 끊김이 아직 있어요.”</p>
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
