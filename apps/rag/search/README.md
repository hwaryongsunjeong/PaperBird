# 오목이 RAG 검색·권한 로직

사용자에게 열람 권한이 있는 문서만 근거로 답하는 사내 문서 챗봇의 로컬 버전이다. 가상 사용자와 가상 문서로만 동작하며 운영 서비스에 연결돼 있지 않다.

## 처리 흐름

```mermaid
flowchart TD
    A[인증 확인] --> B[입력 가드레일<br/>NeMo + LLM]
    B -->|공격·검사 실패| X[고정 안내]
    B --> C[Planner<br/>질문 분류 LLM]
    C -->|인사·범위 밖 등| X
    C -->|목록·건수| M[Document 메타데이터 조회]
    C -->|본문 질문| D[Qdrant 검색 또는 지정 문서 조회]
    D --> E[현재 권한·버전 일괄 확인]
    E --> F[근거 선택]
    F --> G[답변 생성 LLM]
    G --> H[출처·숫자 검사, 말투 정제, 개인정보 마스킹]
    H --> I[생성에 쓴 전체 근거의 권한 최종 확인]
    I --> R[답변과 출처 반환]
    M --> R
```

- 주제 검색은 임베딩 점수와 키워드 일치 점수를 함께 쓴다. 키워드 비교 대상은 권한 필터를 통과한 조각 중 임베딩 순위 500개까지다.
- 본문 질문 하나에 LLM을 최대 3번 호출한다. 목록·건수는 검색과 답변 생성 없이 서버가 처리한다.
- Qdrant의 권한 정보는 1차 필터다. 최종 판단은 Document가 하며, 확인에 실패하면 내용을 반환하지 않는다.
- 최종 확인이 끝나기 전에는 답변을 보내지 않는다. 토큰 스트리밍은 하지 않는다.
- 검색 직후 확인과 LLM 전송 사이에는 권한을 다시 묻지 않는다. 그 사이에 짧은 메모리 계산만 있기 때문이다. 재순위 모델, 추가 LLM 호출, 대기열이 들어오면 전송 직전 확인을 다시 검토한다.

## 파일

| 구분 | 파일 |
|---|---|
| 진입점 | `service.py` (`OmokiService.query`) |
| 입력 검사 | `input_guardrail.py`, `input_rails/` |
| 질문 분류 | `planner.py` |
| 검색·근거 | `retrieval.py`, `evidence_selection.py`, `content_backend.py`, `metadata.py` |
| 권한 확인 | `acl_batch.py`, `backend_client.py`, `document_policy.py`, `policy_backend.py` |
| 생성·출력 검사 | `generation.py`, `persona.txt`, `output_guardrail.py`, `output_policy.json`, `responses.py`, `responses.json` |
| 데이터 형식 | `contracts.py` |
| 로컬 검증 전용 | `local_stack.py`, `local_runtime.py`, `chat.py`, `*_demo.py`, `verify_*.py`, `benchmark_entry.py`, `evaluate_input.py`, `check_*.py`, `compose.yaml`, `local/`, `fixtures/` |
| 실험용, 기본 꺼짐 | `parallel_entry.py` |

`local_stack.py`의 Identity·Document 서버, 테이블, 인덱싱은 로컬 시험용 대역이다. 팀의 API 계약, DB 스키마, 인덱서를 정하지 않는다. 공개 API는 `apps/rag/api`, 인덱서는 `apps/rag/indexer`가 맡는다.

## 로컬 실행

Python 3.12와 Docker Desktop이 필요하다. 이 폴더에서 PowerShell로 실행한다.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-lock.txt
# 최초 한 번: 임베딩 모델을 .cache/에 내려받는다
.\.venv\Scripts\python.exe search_demo.py
Copy-Item .env.example .env   # DEEPSEEK_API_KEY를 직접 입력한다
.\start.ps1
```

`start.ps1`은 MySQL(`127.0.0.1:13306`)과 Qdrant(`127.0.0.1:16333`)를 켜고 가상 데이터를 초기 상태로 맞춘 뒤 대화를 연다. `/exit`로 끝낸다. 실제 질문은 DeepSeek API 비용이 발생한다.

```powershell
# 외부 LLM 호출 없이 고정 응답으로 흐름만 확인
.\start.ps1 -Mock -Question '이번 주 보고서 목표를 알려줘'
# 다른 가상 사용자로 질문
.\.venv\Scripts\python.exe chat.py --user admin --question '가상 게임 주간 보고의 작성자 알려줘'
```

질문 예: `별빛섬 직원 주간 보고 요약해 줘`, `비공개 테스트 만족도 몇 점이야?`, `내가 작성한 문서 몇 개야?`

DB 비밀번호는 로컬 시험용으로 공개된 값이다. 다른 환경에서 쓰지 않는다.

## 테스트

```powershell
# 외부 호출과 DB 없이 실행
.\.venv\Scripts\python.exe -W ignore::DeprecationWarning -m unittest discover -s tests -q
# 실행 중인 로컬 MySQL·Qdrant와 모의 모델
.\.venv\Scripts\python.exe verify_batch_local.py
# 실제 DeepSeek 호출, 비용 발생
.\.venv\Scripts\python.exe verify_live.py --live
.\.venv\Scripts\python.exe evaluate_input.py --live
```

결과는 [테스트 기록](../../../tracks/security/docs/test-records/)에 둔다.

## 모델 설정과 전환

모델 이름과 키는 `.env`에서 바꾼다. 입력 검사, Planner, 답변 모델을 따로 지정할 수 있다. API 주소는 키 유출을 막으려고 공식 DeepSeek 주소만 허용하므로, vLLM으로 바꾸려면 `planner.py`와 `check_env.py`의 주소 검사를 함께 고쳐야 한다. 모델을 바꾼 뒤에는 위 테스트를 모두 다시 실행한다. 임베딩 모델을 바꾸면 전체 재인덱싱도 필요하다.

## 지금 하지 않는 것과 알려진 한계

- 문서 업로드, 이전 대화 이어가기, 사용법 안내, 승인·반려 이력 조회, ABSA 문서 검색은 없다.
- 메타데이터는 제목, 생성 시점, 생성자, 작성자만 공개한다. 팀·상태·유형 필터는 제한 안내를 반환한다.
- 청킹(240자, 겹침 40자)은 로컬 초기값이다. 가상 문서가 1,000자 안팎 이하라 수천 자 문서로는 검증하지 못했다.
- 입력 검사는 평가용 공격 50개 중 7개를 놓쳤다. 권한은 LLM 판정과 별개로 서버가 확인한다.
- 출력 검사는 NeMo가 아닌 규칙 기반이다. `~`, `.`, 제로폭 문자로 끊어 쓴 카드번호·주민번호는 놓칠 수 있다.
- 숫자 검사는 인용한 문서의 근거에 없는 숫자를 막는다. 문장 전체의 사실성은 보장하지 않으며 "3가지"처럼 맞는 표현도 막을 수 있다.
- 검색 직후 확인과 LLM 전송 사이에 권한이 회수되면 본문이 외부 LLM에 전송될 수 있다. 사용자 반환은 최종 확인이 막는다.
