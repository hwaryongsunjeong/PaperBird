# Terraform 원격 state 준비

> state와 plan은 별도의 수동 생성 S3 버킷에 둔다. 새 plan 버킷에는 루트·CodeBuild apply 역할만 읽도록 정책을 적용하고 실제 접근을 검증했다. 아래 정책은 기존 state 버킷에 현재 적용된 정책이다. 진단 파일의 읽기는 루트로 제한한다.

> 경로 변경 준비 중: 목표 state key는 `foundation/terraform.tfstate`와 `cluster/terraform.tfstate`다. 현재 AWS foundation state는 아직 `prod/foundation/terraform.tfstate`에 있으므로 이 문서의 기존 권한·복구 경로와 운영 CodeBuild 설정을 바로 삭제하거나 새 backend로 먼저 실행하면 안 된다. 안전한 복사·잠금·권한 전환 및 검증은 아래 이관 절차를 따른다.

[이슈 #46](https://github.com/hwaryongsunjeong/PaperBird/issues/46)의 작업 기록이다. state용 S3 버킷은 인프라 담당자가 직접 최초 생성한다. Terraform에서 버킷을 생성·import하는 별도 root는 없다. 기존 state가 생긴 경우 이관 방법은 실제 초기화 전에 확인한다.

## 버킷과 state 경계

버킷을 `ap-northeast-1`에 직접 만들고 이름을 팀 내부에서 관리한다. 버킷 버전 관리, 서버 측 암호화와 퍼블릭 액세스 차단 네 가지 설정을 활성화한다. 버킷과 state는 클러스터 종료·복구 시 보존한다. 암호화 방식에 따라 추가 KMS 권한이 필요한 경우 별도로 확인한다.

| Root | 기본 workspace의 state key | 잠금 객체 |
| --- | --- | --- |
| foundation | `prod/foundation/terraform.tfstate` | `prod/foundation/terraform.tfstate.tflock` |
| cluster | `prod/cluster/terraform.tfstate` | `prod/cluster/terraform.tfstate.tflock` |
| data | 후속 root에서 별도 `prod/data/` key 확정 | 해당 key의 `.tflock` |

변경 목표는 `foundation/terraform.tfstate`, `cluster/terraform.tfstate`이며, 향후 data root도 `data/` 아래에 둔다. 위 표는 현재 운영에 적용된 경로다.

### root 최상위 경로 이관 준비

1. 담당자가 plan·apply를 모두 중지하고 실행 중인 빌드와 두 경로의 잠금 객체가 없는지 확인한다. 서로 다른 key의 잠금은 서로를 보호하지 않으므로 전환 중 실행을 재개하지 않는다.
2. 버전 관리에서 기존 foundation state의 현재 버전과 과거 버전을 확인하고 새 key에 객체가 없음을 확인한다. 기존 cluster state는 현재 존재하지 않으나 이전 버전과 삭제 마커도 전환 직전에 다시 확인한다.
3. 두 CodeBuild 역할에 새 state·잠금 key의 최소 접근 권한과 state 삭제 거부를 추가하고, 기존 경로의 접근·보호는 전환이 끝날 때까지 유지한다.
4. 기존 foundation state의 승인된 현재 버전을 `foundation/terraform.tfstate`에 복사하고 내용 해시·lineage·serial을 확인한다. S3 버전 복사는 기존 key의 모든 과거 버전을 옮기지 않으므로 기존 버전을 복구용으로 보존한다. 실제 복사·전환은 아직 수행하지 않았다.
5. 새 backend가 포함된 검토된 변경을 배포하고 각 root에서 원격 초기화와 plan을 실행해 state와 실제 AWS 자원을 대조한다. 이관 전 저장 plan은 이전 backend 정보를 포함할 수 있으므로 사용하지 않고 새 plan을 생성한다.
6. 검증 후 기존 경로의 쓰기를 차단한다. 버킷에서 `prod/`가 기본 목록에 보이지 않도록 이전 현재 객체에 삭제 마커를 둘 수 있지만, 적용 전 기존 버전이 보존되는지와 복구 절차를 담당자에게 설명하고 확인한다. 삭제 마커는 이전 버전을 영구 삭제하지 않으며 버전 표시에서는 여전히 보인다. state 버전을 영구 삭제하지 않는다.

격리된 합성 state로 이관을 시험했다. 기존 key에서 새 key로 S3 복사한 뒤 CodeBuild의 새 backend 초기화·state 읽기에서 같은 lineage, serial과 output을 확인했다(빌드 `44fa1674-749e-484d-b8bf-03dec854ae72`). 앞서 동일한 격리 환경에서 `terraform init -migrate-state`를 두 차례 시험했을 때 새 경로의 lineage가 기대와 달라 원인을 확정하지 못했으므로 운영 이관 방식으로 채택하지 않았다. 모든 시험 객체 버전과 임시 IAM 정책은 제거했으며 실제 state 이관은 하지 않았다.

현재 두 backend는 S3 암호화와 `use_lockfile = true`를 설정한다. 버킷명은 backend 설정 파일로 외부에서 전달한다. `region`·key를 바꾸려면 각 root의 backend와 대상 입력을 함께 검토하고 state 이관 절차를 적용한다. Terraform workspace로 환경을 구분하는 방식은 사용하지 않는다. [S3 backend](https://developer.hashicorp.com/terraform/language/backend/s3)

## 접근과 보호 기준

실행 주체에는 필요한 prefix의 `s3:ListBucket`, state 객체의 `s3:GetObject`·`s3:PutObject`, 해당 `.tflock`의 `s3:GetObject`·`s3:PutObject`·`s3:DeleteObject`를 부여하는 구성을 검토한다. state 객체 삭제 권한은 정상 잠금에 필요하지 않다. 일반 적용 주체에 버킷 삭제 권한을 주지 않도록 IAM·버킷 정책을 구성하고 유효 권한을 검증한다. 관리자 권한이나 다른 정책이 허용하는 권한까지 이 문서의 설계만으로 차단됐다고 가정하지 않는다. 후속 CodeBuild 역할의 신원과 정책은 #48·#49에서 확정한다. [S3 backend 권한](https://developer.hashicorp.com/terraform/language/backend/s3#permissions-required)

### 버킷 정책과 수명 주기 복구

S3 콘솔의 **버킷 → 권한 → 버킷 정책**에서 다음 예제의 계정 ID와 버킷 이름을 바꿔 적용한다. 이 정책은 루트와 두 CodeBuild 역할만 버킷에 접근하도록 제한하며, plan·진단 객체 읽기는 루트만 허용한다. 정책 자체가 IAM 허용을 부여하지는 않는다.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "DenyUnapprovedStatePrincipals",
      "Effect": "Deny",
      "Principal": "*",
      "Action": "s3:*",
      "Resource": [
        "arn:aws:s3:::<STATE_BUCKET>",
        "arn:aws:s3:::<STATE_BUCKET>/*"
      ],
      "Condition": {
        "ArnNotEquals": {
          "aws:PrincipalArn": [
            "arn:aws:iam::<ACCOUNT_ID>:root",
            "arn:aws:iam::<ACCOUNT_ID>:role/paperbird-terraform-plan",
            "arn:aws:iam::<ACCOUNT_ID>:role/paperbird-terraform-apply"
          ]
        }
      }
    },
    {
      "Sid": "DenyPlanReadExceptRoot",
      "Effect": "Deny",
      "Principal": "*",
      "Action": "s3:GetObject*",
      "Resource": [
        "arn:aws:s3:::<STATE_BUCKET>/plans/*",
        "arn:aws:s3:::<STATE_BUCKET>/plan-diagnostics/*"
      ],
      "Condition": {
        "ArnNotEquals": {
          "aws:PrincipalArn": "arn:aws:iam::<ACCOUNT_ID>:root"
        }
      }
    }
  ]
}
```

**관리 → 수명 주기 규칙 생성**에서 `plans/`와 `plan-diagnostics/`에 각각 규칙을 만들고 현재 버전 만료 15일, 비최신 버전 영구 삭제 1일을 설정한다. 동일 prefix별로 만료된 객체 삭제 마커를 제거하는 별도 규칙도 설정한다. state 및 잠금 prefix에는 적용하지 않는다. 각 버전의 실제 영구 삭제 시점은 S3의 비동기 처리에 따라 달라진다.

## 최초 초기화

버킷 설정과 대상 계정을 확인한 뒤 두 root에 각각 `terraform init`을 실행한다. backend는 provider보다 먼저 초기화되므로 provider의 `expected_account_id` 검증만으로 backend 계정을 보호할 수 없다. 버킷명과 승인된 계정 ID 목록을 로컬의 접근 제한된 backend 설정 파일로 제공하고 backend의 `allowed_account_ids`도 지정한다. 같은 계정 ID를 별도로 `TF_VAR_expected_account_id`에 제공한다. 계정·버킷 값은 공개 문서나 PR에 넣지 않는다. backend 설정 파일과 `.terraform` 메타데이터·plan에는 민감한 구성이 포함될 수 있으므로 자격 증명은 환경의 AWS 인증 체인으로 전달한다. [backend 설정](https://developer.hashicorp.com/terraform/language/backend/s3#credentials-and-shared-configuration)

로컬 backend 설정 파일의 형식은 다음과 같다. 대괄호 안에는 신뢰할 수 있는 별도 경로로 확인한 대상 계정 ID를 넣는다.

```hcl
bucket              = "<수동 생성한 버킷 이름>"
allowed_account_ids = ["<대상 계정 ID>"]
```

```sh
terraform -chdir=infra/terraform/foundation init -lockfile=readonly -backend-config=/안전한/경로/backend.hcl
terraform -chdir=infra/terraform/cluster init -lockfile=readonly -backend-config=/안전한/경로/backend.hcl
```

기존 로컬 또는 원격 state가 있으면 현재 위치와 보호된 백업을 먼저 확인하고 `-migrate-state` 등 이관 경로를 별도로 검토한다. backend 초기화는 state를 생성·변경할 수 있으므로 실제 적용 시점과 결과를 기록한다.

## 검증 상태

### 격리된 이전 버전 복구 시험 (#47)

버전 관리가 활성화된 state 버킷에서 실제 root와 다른 무작위 `verification/state-recovery/` 경로를 사용했다. 민감 정보와 실자원 주소가 없는 합성 state의 serial 1·2를 차례로 저장하고, 첫 버전을 같은 격리 key의 새 현재 버전으로 복사했다. 복사 결과가 serial 1과 동일한 것을 확인하고 이 시험에서 생성한 세 버전을 삭제했다. 이후 별도의 무작위 격리 key에서 같은 방법으로 이전 합성 state를 복원하고, 해당 key만 접근하는 임시 IAM 정책과 일회성 CodeBuild buildspec으로 Terraform 1.17.2 backend 초기화와 state 읽기(serial 1)를 확인했다. 빌드 `606d6000-8337-444b-8c1e-3373125e5ed2` 성공 후 임시 IAM 정책과 시험 객체 세 버전을 삭제했다. **이 시험은 실제 운영 state 복구나 실제 자원과의 정합성을 확인한 결과는 아니다.**

실제 복구 전에는 해당 root의 작업을 중지하고 잠금 소유자·현재 버전·복구할 버전과 AWS 실자원을 확인한다. S3 콘솔의 버킷에서 **객체 → 해당 state → 버전**으로 버전 ID와 시각을 확인할 수 있다. S3 콘솔에서 현재 버전을 영구 삭제하면 이전 버전이 현재 버전이 되지만 기존 버전을 되돌릴 수 없게 삭제하므로 실제 복구 절차로 임의 실행하지 않는다. AWS는 이전 버전을 보존하면서 같은 key의 새 현재 버전으로 복사하는 기능을 CLI·SDK에서 제공한다. 운영 state의 복구 후 plan과 실제 자원 대조는 별도 검증이 필요하다. [S3 이전 버전 복원](https://docs.aws.amazon.com/AmazonS3/latest/userguide/RestoringPreviousVersions.html)

`terraform_remote_state`로 root output만 읽더라도 backend 접근 권한이 있으면 state 전체를 직접 읽을 수 있다. 따라서 비민감 VPC ID 등의 전달만을 목적으로 별도 주체에 전체 state 읽기 권한을 주지 않는다. 인프라 담당자는 foundation의 VPC ID 등 비민감 값을 SSM Parameter Store에 별도 저장하고 cluster에서 읽는 방식을 선택했다. 비민감 값은 일반 문자열로 분리하고 읽기 주체·경로별 권한을 제한한다. 파라미터 이름, 수명, Terraform 선언과 접근 권한은 실제 자원과 소비 주체를 구현할 때 정하고 적용·검증한다. 아직 파라미터를 생성하지 않았다. [Terraform 원격 state 접근](https://developer.hashicorp.com/terraform/language/state/remote-state-data)

2026-12-01 인프라 담당자가 버킷을 수동 생성했다. 현재 인증 계정의 소유 버킷이며 리전, 버전 관리, SSE-S3 암호화, 퍼블릭 액세스 차단 네 가지 설정을 확인했다. `foundation`과 `cluster` 각각 원격 backend 초기화와 `plan`을 실행했다. 격리된 임시 state에서 동시 `plan`이 잠금 충돌로 거부되고 작업 종료 후 잠금이 해제됨을 확인했으며, 시험용 객체와 버전은 삭제했다. 실제 root에는 `apply`하지 않았다.

이후 CodeBuild 실행 역할과 버킷 정책을 마련해 미승인 역할의 접근 거부와 적용 역할의 버킷 삭제 거부를 아래와 같이 검증했다. 인프라 자원에 대한 적용 권한과 plan 승인·apply 절차는 #49에서 준비한다.

같은 날 임시 시험 역할을 생성해 검증을 시도했으나 현재 인증 주체가 AWS 계정 루트여서 직접 STS 역할 전환이 거부됐다. 시험 역할과 전용 객체는 정리했다. 후속 실제 접근·거부 시험은 수동 관리할 CodeBuild 실행 역할을 통해 진행할 수 있다. 임시 역할의 결과는 운영 역할의 유효 권한을 대신 증명하지 않는다. 실제 state 버킷에 삭제 요청을 보내지 않는다. [STS AssumeRole](https://docs.aws.amazon.com/STS/latest/APIReference/API_AssumeRole.html)

이후 격리된 임시 CodeBuild 프로젝트와 서비스 역할 두 개로 시험했다. 허용 역할의 시험 객체 읽기와 잠금 객체 쓰기·읽기·삭제가 성공했고, 같은 역할의 시험 state 객체 삭제와 미승인 역할의 시험 객체 읽기는 AccessDenied로 거부됐다. 허용 역할의 버킷 삭제는 IAM 정책 시뮬레이션에서 거부됐다. 실제 버킷 삭제 요청은 보내지 않았다. 임시 프로젝트·역할·객체 버전은 정리했다. 이는 시험 역할에 대한 결과이며, 수동으로 마련할 운영 CodeBuild 역할의 실제 정책과 접근 검증은 남아 있다. IAM 시뮬레이션은 실제 요청 및 모든 정책 조합 검증을 대체하지 않는다. [IAM 시뮬레이션 제한](https://docs.aws.amazon.com/IAM/latest/UserGuide/access_policies_testing-policies.html)

후속 #48에서 수동 생성한 초기 plan 역할은 state 객체·그 버전·버킷 삭제를 명시적으로 거부하며 IAM 시뮬레이션으로 각 거부를 확인했다. 해당 CodeBuild 역할로 격리된 key에서 Terraform 1.17.2 원격 초기화와 plan을 실행한 뒤 시험 객체 버전을 정리했다. 이 역할은 인프라 적용 권한이 없는 초기 plan 기반이다. [CodeBuild 콘솔 구성](./codebuild-console.md)

같은 날 별도의 초기 apply 역할과 CodeBuild 프로젝트를 수동 생성했다. 역할은 Terraform state 및 잠금에 필요한 범위만 허용하며 인프라 리소스 적용 권한은 아직 없다. 이 역할로 격리된 Terraform 초기화·plan이 성공했고, 버킷·state 삭제 명시적 거부를 IAM 시뮬레이션으로 확인했다.

사용자 승인에 따라 루트 계정과 두 CodeBuild 역할을 제외한 모든 주체의 버킷 접근을 명시적으로 거부하는 버킷 정책을 적용했다. 루트·두 CodeBuild 역할의 정상 접근과 IAM에 S3 읽기를 허용받은 미승인 임시 역할의 실제 foundation state key 접근 거부를 확인했다. 정책은 퍼블릭이 아니며 임시 역할과 객체는 정리했다. 추가 운영자·AWS 서비스가 state에 접근하려면 정책을 검토해야 한다. apply 역할의 권한을 확대하거나 정책을 변경할 때는 유효 권한을 다시 검증한다.

추가 결정으로 `plans/`와 `plan-diagnostics/`의 객체는 루트만 읽도록 명시적 거부를 추가했다. 두 CodeBuild 역할에 개별 객체 읽기 IAM 허용을 임시로 부여해도 읽기가 거부됨을 시험하고 임시 권한·객체를 정리했다. 해당 두 prefix에만 현재 버전 15일 및 비최신 버전 1일 수명 주기를 적용했다. 버전 관리와 AWS 비동기 처리 때문에 실제 영구 삭제는 현재 버전의 15일 만료보다 늦으며, 덮어쓴 비최신 버전은 생성 후 15일 전에 삭제될 수 있다. state와 잠금 객체에는 이 수명 주기를 적용하지 않는다.
