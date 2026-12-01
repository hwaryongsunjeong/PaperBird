# Terraform CodeBuild 실행 파일

콘솔에서 GitHub 연결, 역할과 프로젝트를 설정하고 실행하는 방법은 [CodeBuild 콘솔 안내](../../../docs/codebuild-console.md)를 따른다. CodeBuild 프로젝트와 역할은 수동 관리하며 Terraform 소유에서 제외한다. [ADR-44](../../../../tracks/infra/docs/adr/ADR-44-platform-ownership.md)

plan·apply 프로젝트는 GitHub Source로 전환했다. plan은 `buildspec.yml` 내용을 프로젝트에 임시로 직접 입력해 사용하며, 저장소의 buildspec이 develop에 병합되면 경로 참조로 전환한다. apply는 실행기가 검증될 때까지 실패하도록 차단했다. 기존 `reviewed-plan-buildspec.yml`과 `run-reviewed-plan.sh`는 전환 전 설정의 복구에 사용하며 정리 여부는 검증 후 결정한다.

`paperbird-terraform-apply` 프로젝트와 역할은 존재하지만 실제 리소스 변경 권한과 검증된 apply 실행 경로가 없다. #49 완료 전에는 사용하지 않는다. 확인용 plan 파일은 루트만 읽으며 apply에서는 재사용하지 않는다. 사람이 같은 SHA의 apply 빌드를 수동 시작하면 apply 시점에 새로운 plan을 계산하는 것이 목표다. 이전 plan과 실제 변경은 다를 수 있다.

이 디렉터리의 JSON은 콘솔 설정과 복구에 사용하는 정책 참조다. 각 예제의 계정, 버킷, 연결, 리전, 프로젝트와 실제 정책을 대조한다. plan 및 apply 권한 예제에는 Terraform 리소스의 조회·변경 권한이 완성되어 있지 않다. state 버킷 정책은 루트와 두 CodeBuild 역할만 state에 접근하도록 제한하며, plan·진단 객체의 읽기는 루트만 허용한다. `artifact-lifecycle.json`은 결과물의 현재 버전을 15일 후, 이전 버전은 비최신이 된 후 1일 뒤 삭제 대상으로 지정한다. AWS의 비동기 처리로 실제 삭제 시점은 다를 수 있다.

#48에서 `foundation`과 `cluster`의 실제 CodeBuild plan, state 잠금 및 역할 접근 거부를 검증했다. 검증 전용 buildspec은 운영에 사용하지 않아 제거했으며 Git 이력에서 확인할 수 있다. 현재 운영 구성의 변경 전에는 기존 설정을 기록하고 복구 경로와 실제 유효 권한을 확인한다.
