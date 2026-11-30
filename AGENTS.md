# PaperBird 작업 규칙

작업 전에 [공통 하네스](CLAUDE.md), [서비스 경계와 스택](docs/SPEC.md), [라벨별 수정 범위](docs/BOUNDARIES.md)를 읽는다. 변경 경로를 소유한 각 트랙의 `tracks/<트랙>/CLAUDE.md`를 함께 적용한다.

저장소 구조는 [setting.md](setting.md), 작업과 검사 절차는 [워크플로우](tracks/fullstack/docs/workflow.md)를 따른다. 스킬 원본은 [Claude 스킬 목록](.claude/skills/README.md)에서 관리한다.

Codex에서 저장소 스킬을 사용할 때는 원본 변경 후 `python3 .claude/sync-codex-skills.py`로 로컬 사본을 갱신한다.
