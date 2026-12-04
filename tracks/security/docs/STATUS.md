# security STATUS

## 현재 상태

- [오목이 로컬 버전](../../../apps/rag/search/README.md)을 추가했다 (#20). 가상 데이터로 입력 검사, 질문 분류, 권한 검색, 답변 생성, 출력 검사가 이어진다. 결과는 [첫 검증](test-records/2026-12-03-omoki-local.md)과 [긴 보고서 검증](test-records/2026-12-04-omoki-local.md)에 있다.
- 로컬에서 쓴 DeepSeek·NeMo·MiniLM은 SPEC에 없어 [ADR-20](adr/ADR-20-omoki-local-stack.md)으로 팀장 승인을 요청한다.
- [검증 도구 경로](../../../sc-test/README.md)를 지정했다.

## 다음 작업

- Document 권한 일괄 확인, 본문·메타데이터 조회 계약과 전달 회수 검증 조건을 풀스택과 합의한다.
- 청킹, 임베딩 모델, 키워드 색인, Qdrant 권한 저장 단위를 인프라와 정한다.
- 출력 검사에 NeMo를 적용할지 정한다 (#20).
