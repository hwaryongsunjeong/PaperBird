import styled from '@emotion/styled';
const Chart = styled.div`
  position: relative;
  height: 220px;
  margin: 24px 0 32px;
  display: flex;
  justify-content: space-around;
  align-items: end;
  background: repeating-linear-gradient(
    to top,
    #e4e4e7 0 1px,
    transparent 1px 25%
  );
  .barGroup {
    width: 7%;
    background: #eac4b1;
    position: relative;
    border-radius: 5px 5px 0 0;
  }
  .positive {
    position: absolute;
    bottom: 0;
    width: 100%;
    background: #94bfb5;
  }
  .barGroup:last-of-type .positive {
    background: #408e7b;
  }
  .barGroup small {
    position: absolute;
    top: 100%;
    left: 50%;
    transform: translateX(-50%);
    padding-top: 8px;
  }
  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    overflow: visible;
  }
`;
export function WeeklyTrend({ scores }: { scores: number[] }) {
  const history = [78, 80, 82, 84, ...scores.slice().reverse()],
    dates = [
      '10/9',
      '10/16',
      '10/23',
      '10/30',
      '11/6',
      '11/13',
      '11/20',
      '11/27',
    ];
  const points = history.map((v, i) => [((i + 0.5) * 100) / 8, 100 - v + 15]);
  return (
    <>
      <h2>추천 · 비추천 추이 (주간)</h2>
      <small>추천　·　비추천　·　추천 비율</small>
      <Chart
        aria-label={history
          .map((v, i) => dates[i] + ' 추천 ' + v + '%')
          .join(', ')}
      >
        {history.map((v, i) => (
          <div
            className="barGroup"
            key={dates[i]}
            style={{ height: 66 + [0, 8, 6, 15, 11, 18, 14, 22][i] + '%' }}
          >
            <div className="positive" style={{ height: v + '%' }} />
            <small>{dates[i]}</small>
          </div>
        ))}
        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none">
          <polyline
            fill="none"
            stroke="#52525b"
            vectorEffect="non-scaling-stroke"
            strokeWidth="2"
            points={points.map((p) => p.join(',')).join(' ')}
          />
          {points.map(([x, y]) => (
            <ellipse
              key={x}
              cx={x}
              cy={y}
              rx=".6"
              ry="1.4"
              fill="white"
              stroke="#52525b"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
      </Chart>
    </>
  );
}
export function SentimentBars({ values }: { values: number[] }) {
  return (
    <>
      <h2>속성별 감성 분포</h2>
      <small>긍정　·　중립　·　부정</small>
      {['콘텐츠', '그래픽', '최적화', '버그'].map((name, i) => (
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
            <span style={{ width: values[i] + '%', background: '#438c79' }} />
            <span style={{ width: '12%', background: '#d4d4d8' }} />
          </div>
          <small>{values[i]}%</small>
        </div>
      ))}
    </>
  );
}
