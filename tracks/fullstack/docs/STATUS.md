# fullstack STATUS

## 현재 상태

- pnpm 워크스페이스 준비 완료 (#8)
- `packages/schemas` (`@paperbird/schemas`) — zod 공유 패키지, 예시 `healthResponseSchema`, 검사 스크립트 6개 (#9)
- `apps/web` (`@paperbird/web`) — Next.js 16.4.6 App Router, vanilla-extract(테마 토큰 `src/styles/theme.css.ts`), TanStack Query Provider, 예시 `HealthBadge`, 검사 스크립트 6개 (#10)
- `apps/api` (`@paperbird/api`) — NestJS 12 (ESM), `GET /health`가 `@paperbird/schemas`로 응답 검증, 검사 스크립트 6개 (#11)
  - 템플릿 기본의 `@nestjs/observe`(외부 텔레메트리)·하위 `CLAUDE.md`·배포 스크립트·supertest는 제거 (journal 2026-11-27-api-template-cleanup)
  - vanilla-extract Turbopack 지원은 플러그인 옵션 `unstable_turbopack: { mode: 'auto' }`로 켬 — 옵션명이 unstable이라 플러그인 업데이트 시 확인 필요

- #27 — 단일 워크스페이스 가입, 팀별 초대, 쿠키 세션, 관리자 화면과 #12 문서 권한 연결.

## 다음 작업

- #12 → #27 순서로 리뷰·머지. #27은 보안 트랙 리뷰 대상.
