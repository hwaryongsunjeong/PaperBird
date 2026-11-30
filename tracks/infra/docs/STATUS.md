# infra STATUS

## 현재 상태

- [인프라 저장소 목표 구조](../../../infra/README.md)와 영역별 역할 문서화 (#32)
- [RAG 인덱서](../../../apps/rag/README.md)의 담당 경로를 MSA 규칙에 명시했다.
- [AWS·EKS, Terraform, GitOps, CI/CD 작업 계획](./platform-plan.md)을 정리했다. Terraform 실행은 CodeBuild, 이미지 빌드·게시는 배포 단위별 GitHub Actions, EKS 배포는 Argo CD를 기준으로 계획한다.
- AWS 환경 구성, Terraform 코드, Argo CD 설정, 서비스별 CI 워크플로우는 구현 전이다.

## 다음 작업

1. 개발 AWS 계정·리전·담당 범위를 확인한다.
2. 비용·쿼터·호환 버전과 변경 승인 조건을 점검한 뒤 원격 state와 CodeBuild 실행 환경을 준비한다.
3. VPC·EKS·Argo CD를 구성하고, 빌드 조건이 갖춰진 첫 배포 단위의 ECR 게시·GitOps 배포·롤백을 검증한다.

Document 스냅샷 이벤트와 Qdrant 적재 필드의 교차 트랙 협의는 후속 RAG 인덱서 작업에서 진행한다.

## 아키텍처 참고 문서

- [아키텍처 요약](./references/PaperBird-Architecture-Summary-v0.1.md) — 기능 흐름, 서비스 간 연결과 배포 개요.
- [상세 아키텍처](./references/PaperBird-Architecture-v0.1.md) — AWS·EKS, 서비스 경계, GitOps, 운영·복구의 설계 근거.

두 문서는 설계 초안이다. 프로젝트 기준은 [SPEC](../../../docs/SPEC.md), 인프라 작업의 순서와 완료 기준은 [작업 계획](./platform-plan.md)을 따른다.
