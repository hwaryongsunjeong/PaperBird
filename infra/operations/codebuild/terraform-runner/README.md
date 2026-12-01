# CodeBuild Terraform 실행 기반 준비

이 경로는 [#48](https://github.com/hwaryongsunjeong/PaperBird/issues/48)의 수동 관리 실행 기반을 기록한다. CodeBuild 프로젝트와 실행 IAM 역할은 Terraform으로 생성하지 않는다. [소유권 ADR](../../../../tracks/infra/docs/adr/ADR-44-platform-ownership.md)

`bootstrap-buildspec.yml`은 AWS 계정과 S3 접근 및 격리된 잠금 객체의 생성·조회·삭제만 확인한다. Terraform plan이나 apply, GitHub 소스 실행은 수행하지 않는다. CodeBuild 환경변수에는 계정 ID와 state 버킷명을 전달하며 실제 값은 이 저장소에 기록하지 않는다.

`isolated-terraform-buildspec.yml`은 공식 배포 파일의 고정 SHA-256을 검증한 Terraform 1.17.2로 검증 전용 S3 key를 초기화하고 예제 plan을 실행한다. 실제 root나 리소스 apply는 수행하지 않는다. 빌드 명령 또는 환경변수 override 권한은 실행 역할의 state 권한을 사용할 수 있는 권한이므로 관리자로 제한하고 감사한다.

2026-12-01 기본 buildspec 및 격리된 Terraform 초기화·plan이 CodeBuild에서 성공했다. plan 역할의 `s3:DeleteBucket`, state의 `s3:DeleteObject`·`s3:DeleteObjectVersion`은 각각 명시적 거부로 시뮬레이션됐다. 시험 객체 버전은 정리했다. 이 시험은 실제 root의 CodeBuild plan을 확인한 결과는 아니다.

`denied-buildspec.yml`을 사용한 실제 시험에서 실행 역할이 CodeBuild 빌드를 다시 시작하려는 요청은 AccessDenied로 거부됐다. 이 결과만으로 계정의 모든 사용자·역할에 대한 실행 권한 경계가 검증된 것은 아니다.

2026-12-01 계정의 IAM 사용자 4개와 역할 5개를 대상으로 두 프로젝트의 `codebuild:StartBuild`·`codebuild:UpdateProject`를 IAM 정책 시뮬레이션한 결과 허용은 없었다. 누락된 S3 조건에는 시험 값을 지정했다. 루트는 이 시뮬레이션 대상이 아니며, 이 결과는 실제 요청이나 모든 조직·리소스 정책 및 향후 권한 변경의 검증을 대체하지 않는다.

`reviewed-plan-buildspec.yml`과 `run-reviewed-plan.sh`는 실제 root의 plan 경로다. 2026-12-01 plan 프로젝트의 기본 buildspec으로 `reviewed-plan-buildspec.yml`을 연결했다. 지정 SHA가 고정 저장소의 `develop` 현재 HEAD와 일치할 때만 source를 사용하며, 계정·root·Terraform 버전 및 provider lockfile을 확인하고 plan 파일의 SHA-256과 S3 버전 ID를 기록하도록 작성했다. plan과 실패 진단 로그는 민감할 수 있어 암호화된 S3 객체로만 보관하고 CodeBuild 로그에는 참조만 출력하도록 설계했다. plan 역할에는 `plans/`·`plan-diagnostics/` 쓰기만 부여하고 두 경로의 암호화·버전 저장을 시험했다. 사용자의 결정에 따라 결과물은 루트만 읽고, S3 만료 기준은 15일이다. 실행 승인 정책과 override 제한의 지속적인 재검증은 후속 운영 작업이다. plan 렌더링·승인·동일 파일 수동 apply와 stale plan 거부는 #49에서 구현·검증한다.

2026-12-01 CodeBuild에서 전용 Terraform fixture로 plan 실행기의 초기화부터 plan 객체 생성까지 시험하고 S3 암호화·버전·메타데이터와 다운로드한 파일의 SHA-256을 확인했다. 시험 객체는 정리했다. 이 시험은 Git 소스 승인 확인을 대체했으므로 실제 GitHub 소스 검증이나 실제 root의 plan 성공을 증명하지 않는다. 소스 SHA·계정·root 오류의 거부와 실패 진단 업로드 경로는 로컬에서 별도로 확인했다.

기본 buildspec을 연결한 뒤 SHA 없이 실행하거나 현재 `develop`과 다른 SHA를 전달하면 차단되며, CodeBuild에서 실제 GitHub `develop`을 가져와 지정 SHA와 일치하는지 확인하는 별도 시험이 성공했다. SHA와 `TF_ROOT`는 루트가 실행 시 전달한다.

2026-12-01 PR #93 병합 후 `develop` 커밋 `a4b754754630f3d37bc9873f9d89b5737f222414`로 실제 `foundation`과 `cluster` 각각 CodeBuild plan을 실행했다. 두 실행과 S3의 버전·암호화·메타데이터·SHA-256 검증이 성공했고, 동일한 Terraform/provider로 각 plan을 읽어 생성·수정·삭제 대상이 0개임을 확인했다. apply는 실행하지 않았다. private EKS 관리 경로는 K1/K2/K4에서 별도 검증한다.

`state-bucket-policy.example.json`은 2026-12-01 사용자 승인 후 적용한 버킷 정책의 예제다. 루트 계정과 두 CodeBuild 역할 이외의 주체는 거부하며, `plans/`와 `plan-diagnostics/`의 객체 읽기는 두 CodeBuild 역할을 포함해 루트 이외의 모든 주체에게 명시적으로 거부한다. 추가 운영자나 AWS 서비스의 접근도 막으므로 필요 시 정책을 검토·변경해야 한다. 정책 자체는 권한을 허용하지 않으며 허용된 주체도 별도의 IAM 권한이 필요하다.

`artifact-lifecycle.json`은 두 결과물 prefix에만 적용한 15일 만료 정책이다. 버전 관리 버킷에서 현재 버전은 15일 이후 삭제 마커가 생성되고, 이전 버전은 비최신 상태가 된 후 1일이 지나면 영구 삭제 대상이 된다. 객체가 덮어쓰이면 이전 버전이 생성 후 15일 전에 삭제될 수 있다. AWS의 비동기 처리와 버전 전환 시점 때문에 물리적 삭제는 생성 후 정확히 15일이 아니며 더 늦다. state와 잠금 객체의 prefix에는 이 만료 정책이 적용되지 않는다. [S3 수명 주기](https://docs.aws.amazon.com/AmazonS3/latest/userguide/intro-lifecycle-rules.html)

루트에서 수동 apply할 때 CodeBuild에서 만든 plan 파일만 내려받으면 충분하다고 가정하지 않는다. Terraform은 다른 실행 환경에서 동일한 plan을 적용할 때 작업 디렉터리의 절대 경로, 운영체제·CPU 및 동일 provider가 필요할 수 있다. 승인된 plan·실행 환경 보존과 재현, 대상·SHA·해시 검증 및 실제 apply는 #49에서 별도로 구현하고 격리 검증한다. [Terraform 자동화](https://developer.hashicorp.com/terraform/tutorials/automation/automate-terraform)

실행 역할은 해당 CodeBuild 프로젝트만 신뢰하고 `foundation`·`cluster` state와 잠금 객체, 검증용 prefix에 필요한 S3 권한만 부여한다. state 객체 삭제와 버킷 삭제는 명시적으로 거부한다. CloudWatch Logs는 해당 프로젝트의 로그 그룹으로 제한하고, 실 리소스 관리 권한은 아직 추가하지 않는다. IAM 설정과 실제 유효 권한, 외부 principal의 접근, 실행 시작 및 buildspec 변경 권한을 확인하기 전까지 이를 운영용 apply 역할로 사용하지 않는다.

프로젝트와 역할을 수동 생성·변경할 때는 인프라 작업 기록에 목적, 설정, 담당, 변경 내용 및 검증 결과를 남기고, 설정을 재생성할 수 있는 절차와 값의 보관 위치를 유지한다. 계정 번호·시크릿·Terraform state·plan은 공개 문서나 로그에 넣지 않는다. 실제 적용과 복구 절차는 #48에서 구체화한다.

## 최초 구성과 복구 기준

2026-12-01 인프라 담당자 승인에 따라 도쿄 리전에 다음 초기 구성요소를 만들었다. 모두 수동 관리하며 EKS 삭제 대상이 아니다.

- CodeBuild 프로젝트와 서비스 역할: `paperbird-terraform-plan`. 역할의 신뢰 대상은 해당 계정의 해당 CodeBuild 프로젝트로 제한한다.
- 프로젝트: `NO_SOURCE`, `NO_ARTIFACTS`, `LINUX_CONTAINER`, `aws/codebuild/standard:7.0`, `BUILD_GENERAL1_SMALL`, 제한 시간 10분. plan 프로젝트의 기본 buildspec은 `reviewed-plan-buildspec.yml` 내용이다. VPC 연결은 없다.
- CloudWatch 로그 그룹: `/paperbird/codebuild/terraform-plan`, 보존 14일. 빌드 로그는 접근을 제한하며 state와 plan을 출력하지 않는다.
- CodeBuild 환경변수 `STATE_BUCKET`과 `EXPECTED_ACCOUNT_ID`에는 각각 수동 생성한 버킷명과 대상 계정 ID를 설정한다. 환경변수는 비밀 저장소가 아니므로 자격 증명이나 비밀값을 넣지 않는다.
- 역할 인라인 정책 `state-and-logs`: `permissions-policy.example.json`. 신뢰 정책: `trust-policy.example.json`. 예제의 `<ACCOUNT_ID>`와 `<STATE_BUCKET>`은 실제 대상값으로 대체하고 리전·프로젝트명·로그 그룹을 함께 확인한다. 검증 전용 key 접근 권한도 포함한다.
- 2026-12-01 같은 방식으로 `paperbird-terraform-apply` 프로젝트와 실행 역할, `/paperbird/codebuild/terraform-apply` 로그 그룹을 추가했다. 역할 정책은 `apply-permissions-policy.example.json`, 신뢰 정책은 `apply-trust-policy.example.json`이다. 이 초기 역할에는 인프라 변경 권한이 없다. 이후 사용자가 루트 수동 apply를 결정했으므로 이 프로젝트는 실제 apply에 사용하지 않는다.

복구할 때는 같은 이름의 자원과 기존 설정을 먼저 확인하고 덮어쓰지 않는다. 신뢰·권한 정책과 로그 그룹을 재생성하고 보존 기간을 적용한 뒤, 위 설정과 buildspec으로 CodeBuild 프로젝트를 만든다. 대상 계정과 버킷 설정을 확인하고 `bootstrap-buildspec.yml`을 사용해 로그와 격리된 잠금 객체의 접근을 검증한다. 이후 실제 역할의 유효 권한, 외부 principal 거부, state 복구 및 승인을 별도로 재검증한다. 프로젝트의 buildspec과 환경변수 override를 포함한 실행·수정 권한은 엄격히 제한한다.
