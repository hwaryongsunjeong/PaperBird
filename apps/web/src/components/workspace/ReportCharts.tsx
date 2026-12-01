export function WeeklyTrend({ scores }: { scores: number[] }) {
  const history = [78, 80, 82, 84, ...scores.slice().reverse()];
  const dates = [
    '10/9',
    '10/16',
    '10/23',
    '10/30',
    '11/6',
    '11/13',
    '11/20',
    '11/27',
  ];
  const totals = [132, 151, 148, 166, 156, 170, 162, 178];
  const x = (i: number) => 40 + i * 80,
    y = (v: number) => 190 - v * 1.7;
  return (
    <>
      <h2>추천 · 비추천 추이 (주간)</h2>
      <small>추천　·　비추천　·　추천 비율</small>
      <svg
        data-export-chart=""
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 640 220"
        width="100%"
        role="img"
        aria-label={dates
          .map((date, i) => date + ' 추천 ' + history[i] + '%')
          .join(', ')}
      >
        {[40, 90, 140, 190].map((line) => (
          <path key={line} d={'M0 ' + line + ' H640'} stroke="#eee" />
        ))}
        {history.map((v, i) => (
          <g key={dates[i]}>
            <rect
              x={x(i) - 20}
              y={190 - totals[i]}
              width="40"
              height={totals[i]}
              fill="#eac4b1"
            />
            <rect
              x={x(i) - 20}
              y={190 - (totals[i] * v) / 100}
              width="40"
              height={(totals[i] * v) / 100}
              fill={i === 7 ? '#408e7b' : '#94bfb5'}
            />
            <text x={x(i)} y="211" textAnchor="middle" fontSize="13">
              {dates[i]}
            </text>
          </g>
        ))}
        <polyline
          fill="none"
          stroke="#444"
          strokeWidth="2"
          points={history.map((v, i) => x(i) + ',' + y(v)).join(' ')}
        />
        {history.map((v, i) => (
          <g key={i}>
            <circle cx={x(i)} cy={y(v)} r="3" fill="white" stroke="#444" />
            <text x={x(i)} y={y(v) - 8} textAnchor="middle" fontSize="12">
              {v}%
            </text>
          </g>
        ))}
      </svg>
    </>
  );
}
export function SentimentBars({ values }: { values: number[] }) {
  return (
    <>
      <h2>속성별 감성 분포</h2>
      <small>긍정　·　중립　·　부정</small>
      {[
        '최적화',
        '버그 · 안정성',
        '결제 · BM',
        '밸런스',
        '조작감',
        '그래픽 · 연출',
      ].map((name, i) => (
        <div
          key={name}
          style={{
            display: 'grid',
            gridTemplateColumns: '60px 1fr 40px',
            alignItems: 'center',
            gap: 10,
            margin: '18px 0',
          }}
        >
          <small>{name}</small>
          <div
            style={{
              height: 10,
              borderRadius: 5,
              background: '#df9872',
              display: 'flex',
              overflow: 'hidden',
            }}
          >
            <span
              style={{
                width:
                  ([values[2], values[3], 37, 56, 64, values[1]][i] ?? 50) +
                  '%',
                background: '#438c79',
              }}
            />
            <span style={{ width: '12%', background: '#d4d4d8' }} />
          </div>
          <small>{['+14', '+9', '+11', '+1', '−2', '−3'][i]}%p</small>
        </div>
      ))}
    </>
  );
}
