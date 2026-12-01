# fullstack STATUS

## 현재 상태

- 회사 만들기 화면에서 인증 안내와 첫 스페이스 진입을 연결했다 (#98).

- 회원가입 화면에 계정·회사 2단계 표시, 입력 검증, 필수·선택 약관 동의를 구현했다 (#96).

- 웹·Identity·Document와 RAG HTTP API의 디렉토리 및 소유 경계를 마련했다. 웹에 Emotion 기반 로그인 화면과 상태 미리보기를 추가했다 (#94). [구조](../../../setting.md)
- pnpm 워크스페이스와 [공유 스키마 패키지](../../../packages/schemas/package.json)를 유지한다.

## 다음 작업

- Identity·Document 실행 단위를 준비한다.
- 문서 확정본과 현재 권한 확인, RAG 검색, ABSA 대시보드와 주간 보고서 요청의 공통 입출력 예시를 담당 트랙과 검토한다.
- 기존 이슈 #12 구현 진입점과 수용 기준은 새 Document 경계에 맞춰 Projects에서 확인한다.
