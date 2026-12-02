# API 구현 및 화면 연결 현황

기준: 2026-12-02, `fix/fullstack/design-parity`. **서비스 전체 API는 아직 완성되지 않았다.** 서버의 엔드포인트 구현, 실제 화면 연결, 운영 연동은 서로 다른 완료 조건이다.

## 구현된 범위

| 기능 | 실제 서버 | 연결 화면 / 제한 |
| --- | --- | --- |
| 회사 관리자 가입·로그인·로그아웃·세션·CSRF | Identity `/v1/auth/*` | `/workspace`에서 동작. 시안 `/login`, `/signup`은 아직 프리뷰 흐름 |
| 회사·스페이스 조회/생성 | Identity `/v1/companies/:id/spaces` | `/workspace`, 서버 계정으로 `/spaces/new` |
| 구성원 조회·역할·활성 상태·스페이스 배정 | Identity `/v1/companies/:id/members` | `/workspace` 구성원 화면. 기존 조직도 프리뷰와 자동 동기화되지 않음 |
| 초대 생성·수락 | Identity `/v1/companies/:id/invites`, `/v1/invites/:token/accept` | 수동 링크 전달. `/workspace#invite=...`, 생성 후 초대 화면. 실제 초대 이메일은 미발송 |
| 내 프로필·알림 설정 | Identity `GET/PATCH /v1/account/profile` | 로그인한 `/me`. 비로그인 프리뷰와 구분 |
| 현재 비밀번호 확인 후 변경 | Identity `POST /v1/account/password` | `/me` 보안 탭. 다른 세션 폐기. 이메일 기반 재설정과는 별도 |
| 스페이스 설정·삭제 | Identity `/v1/spaces/:id/settings`, `DELETE /v1/spaces/:id` | UUID 스페이스 설정. 관리자만 변경, 이름 확인 후 논리 삭제 |
| 템플릿·블록 CRUD | Document `/v1/spaces/:id/templates`, `/blocks` | `/workspace` 카탈로그. 기본 54개 템플릿·43개 블록 시드. 시스템 양식은 읽기 전용 |
| 문서 생성·조회·저장·계층·초안 삭제 | Document `/v1/spaces/:id/documents` | `/workspace` 문서. 버전 충돌 409, 작성자/리뷰어/참조자 ACL |
| 검토 요청·확정·반려·이력 | Document 문서의 `/review-request`, `/approve`, `/reject`, `/history` | 지정된 현재 팀장 리뷰어만 확정/반려. 현재 사유와 과거 이력 분리 |
| 댓글·작성자 답글 | Document 문서의 `/comments` | 리뷰어·참조자 원댓글, 작성자만 댓글당 1개 답글. 반려 사유도 댓글에 기록 |
| 감사 데이터 | 각 Document 변경 트랜잭션 | DB 기록만 구현. 독립 감사 조회 UI/운영 파이프라인 완료를 뜻하지 않음 |

## 아직 남은 범위

| 영역 | 현재 상태 | 남은 일 |
| --- | --- | --- |
| 기존 디자인 화면과 서버의 통합 | 프리뷰와 `/workspace` 서버 화면이 공존 | 홈·칸반·갤러리·조직도·문서 시안 화면을 실제 계정/서버 데이터로 전환 |
| 인증 이메일·비밀번호 찾기 | 안내/프리뷰 | 발송 공급자, 토큰 발급/소비/만료, 재발송 제한, 실제 라우트 연결 |
| 전역 검색·RAG 답변·오목이 | 프론트 프리뷰 | 검색/답변 서비스, 인덱싱, 근거 문서와 요청 시점 권한 재검사 |
| Steam/ABSA·주간 유저 반응 보고서 | 프리뷰·설정 저장 | 리뷰 수집·분석·집계·정기 생성·전달·실패 재처리 |
| 달력·일정·알림·열람 지표 | 브라우저 프리뷰 중심 | 서버 저장·읽음 처리·자동 이벤트·실시간 갱신 |
| 확정본/첨부파일 | 구조화 SQL 본문·작은 아바타 데이터 저장 | S3 원본/확정 스냅샷·업로드 정책·보관/삭제·미디어 처리 |
| Outbox·SNS/SQS | 미연결 | 트랜잭션 이벤트 발행·중복/재시도·서비스 간 계약 |
| 구성원 30일 복구 정책 | 현재 활성/비활성 API | 30일 정책·삭제/복구 이력·보존 규칙 설계 및 승인 |
| 결제 | 준비 중 alert | 공급자·청구·구독·웹훅 설계 |
| 운영 배포 | 로컬 실행만 확인 | DB 공유 인증 제한은 추가됨. 프록시 정책·모니터링·백업/복구·분산 부하·운영 검토는 남음. 이번 작업은 인프라/보안 폴더를 변경하지 않음 |

`apps/rag`, `apps/absa`는 현재 README 수준의 디렉터리이며 실행 가능한 구현/테스트가 없다. 비밀번호 변경 API가 있다고 비밀번호 찾기 이메일이 구현된 것은 아니며, `approved` 상태가 검색 인덱싱·외부 전달까지 끝났다는 뜻도 아니다.

## 계약과 검증 범위

기본 Identity/Document OpenAPI는 `contracts/openapi/`에 있다. 최근 승인된 프로필·스페이스 설정 확장은 해당 서비스 README와 [설계안](2026-12-02-account-space-settings-api.md)에 기록돼 있다. 이번에는 공통 contracts 파일을 수정하지 않았다. 공개 계약과 구현의 동기화가 후속 작업이다.

구현 세부는 [Identity README](../../../../apps/identity/README.md), [Document README](../../../../apps/document/README.md)를 참조한다. 이번 실제 실행 결과와 남은 리뷰 상태는 [검사 기록](../research/2026-12-02-architecture-test-review.md)에 구분했다.

## 2026-12-03 운영 출시 차단

로컬 DB 공유 인증 제한은 구현했으나 프록시 체인에서의 원본 IP 식별은 미검증이다. 모든 이용자가 프록시 IP 한 버킷에 합산될 수 있으므로 [인증 배포 게이트](2026-12-03-auth-production-gates.md)를 출시 전 필수 항목으로 등록했다. 인프라/보안 담당의 실제 경로·위조 헤더 차단·다중 인스턴스 확인 전에는 운영 준비 완료로 판단하지 않는다.
