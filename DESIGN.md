# PaperBird DESIGN.md

> 기획서 v5.2.0 기준 디자인 토큰. 프론트엔드와 AI 에이전트는 이 값만 쓴다.
>
> 적용 순서: 기능 1(문서 템플릿)은 REA로 컨플루언스 수준 기능을 먼저 구현·검증한 뒤, 이 파일의 토큰으로 PaperBird 스타일을 입힌다. 기능 코드에는 색상·폰트 값을 직접 쓰지 않고 토큰 변수만 참조한다.

## Brand
- 로고 A — 가로형 시그니처: 버건디 종이새 심볼 + `PaperBird` 워드마크(Noto Serif KR 700). GNB·로그인·랜딩·문서 헤더.
- 로고 B — 왁스씰 엠블럼: 칸반 `확정` 도장, 파비콘·앱 아이콘, 확정 스냅샷 표지 전용.
- 여백: 심볼 높이의 1/2 이상. 최소 크기: A 가로 96px / B 지름 24px.
- 금지: 심볼 색 변경, 기울이기, 그림자, 워드마크 서체 교체, 왁스씰 장식용 반복.
- 캐릭터: AI 비서 `오목이`(흰머리오목눈이). 오리가미 면 분할의 흰 몸통 + 잉크색 날개·발, 원형 프레임에 담아 사용.

## Color Tokens
```css
/* Base */
--color-white:       #FFFFFF;
--color-ink:         #1A1A1A;  /* 본문·워드마크 */
--color-ink-70:      #4D4D4D;
--color-ink-40:      #999999;
--color-ink-10:      #E6E6E6;  /* 구분선 */
--color-fog:         #F5F4F2;  /* 페이지 배경 */

/* Point — 확정·핵심 CTA에만 */
--color-burgundy:    #7A1F2E;
--color-burgundy-dk: #5E1723;  /* hover / pressed */
--color-burgundy-lt: #F3E6E8;  /* 선택 배경 */
--color-slate:       #5B6B7A;  /* 검토중 */

/* Paper — 보고서 문서 화면 */
--paper-bg:          #F1ECE3;
--paper-bar:         #E7E0D4;
--paper-line:        #B5A892;
--paper-line-soft:   #D9D0C1;
--paper-text:        #4A3F35;

/* Semantic */
--success: #2E7D4F;
--warning: #C97A1A;
--error:   #C0392B;
--info:    #3B6EA5;
```

## Kanban Status
| 상태 | 배경 | 텍스트 | 토큰 |
|---|---|---|---|
| 작성중 | #999999 | #FFFFFF | ink-40 |
| 작성완료 | #4D4D4D | #FFFFFF | ink-70 |
| 검토대기 | #F5F4F2 | #999999 | fog / ink-40 |
| 검토중 | #5B6B7A | #FFFFFF | slate |
| 확정 | #7A1F2E | #FFFFFF | burgundy (+ 왁스씰) |

## Typography
| 용도 | 폰트 | 대체 |
|---|---|---|
| UI 전반 | Pretendard | SUIT |
| 문서 타이틀 | Noto Serif KR | 리디바탕 |
| 영문·숫자 | Inter (tabular-nums) | — |
| 코드 | JetBrains Mono | IBM Plex Mono |

| 스케일 | 스펙 |
|---|---|
| Display | Noto Serif KR 700 · 32/40 |
| Heading | Pretendard 700 · 20/28 |
| Body | Pretendard 400 · 15/24 |
| Caption | Pretendard 500 · 12/18 |

## Rules
- burgundy는 한 화면에 1곳(확정 뱃지 또는 주 CTA)만 쓴다.
- error는 상태 뱃지에 쓰지 않는다(버건디와 혼동). 폼 오류 메시지에만 쓴다.
- 텍스트 대비 WCAG AA(4.5:1) 이상.
