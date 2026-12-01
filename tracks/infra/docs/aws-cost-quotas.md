# AWS 비용과 서비스 쿼터

[이슈 #41](https://github.com/hwaryongsunjeong/PaperBird/issues/41)의 산정 초안이다. 기준 리전은 `ap-northeast-1`이고 가격 출처 확인일은 2026-12-01이다. 실제 계정의 적용 쿼터, 사용량과 승인 한도는 아직 확인하지 못했다. 따라서 총액과 예산 충족 여부는 미확정이다.

## 아키텍처의 산정 입력

[상세 아키텍처 §15](./references/PaperBird-Architecture-v0.1.md)는 4주 AWS 기본 예산 $500, 추가 $50+α 협의 가능, OpenAI 임베딩 약 $30 별도라는 가정을 둔다. 기준 기간은 28일 672시간이며, 기본 CPU On-Demand 노드 1대와 추가 CPU, GPU Spot 1대 합계 160시간, 관측 신호 28일 보관을 고려한다. CPU·GPU 기종, 실제 트래픽·저장량, 세금·크레딧은 미정이다.

표준 지원 EKS 클러스터 한 개를 672시간 운영하면 관리비는 $0.10 × 672 = **$67.20**이다. 확장 지원은 $0.60/시간이며 같은 시간 기준 $403.20이다. 컴퓨팅·네트워크와 다른 서비스 비용은 별도다. [EKS 가격](https://aws.amazon.com/eks/pricing/)

## 비용 모델

기본 시나리오는 웹·API 상시 운영과 GPU 시간제다. 상한 시나리오는 추가 CPU 및 GPU 사용량, 저장·네트워크 트래픽, 백업과 복구 반복에 대한 상한이 정해져야 계산할 수 있다. 표의 미정 값을 0으로 간주하지 않는다.

| 항목 | 4주 기본·상한 산정식 또는 필요한 입력 | 근거 |
| --- | --- | --- |
| EKS | 클러스터 수 × 지원 유형별 시간 × 시간 단가. 기본 1개·표준 지원·672시간 | [EKS](https://aws.amazon.com/eks/pricing/) |
| CPU·GPU | 기종별 인스턴스 수 × 시간 × 해당 On-Demand 또는 실제 Spot 단가. 기본 CPU 672시간, GPU 160시간 | [EC2 On-Demand](https://aws.amazon.com/ec2/pricing/on-demand/), [EC2 Spot](https://aws.amazon.com/ec2/spot/pricing/) |
| EBS | 볼륨 종류별 GB-월, 추가 IOPS·처리량, 스냅샷 저장·요청량 | [EBS](https://aws.amazon.com/ebs/pricing/) |
| NAT·endpoint·전송·공인 IPv4 | NAT 수와 시간·처리 GB, endpoint별 시간·처리량, AZ 간·인터넷 전송과 IPv4 개수·시간 | [VPC](https://aws.amazon.com/vpc/pricing/), [PrivateLink](https://aws.amazon.com/privatelink/pricing/), [공인 IPv4](https://aws.amazon.com/vpc/pricing/) |
| NLB·CloudFront | NLB 시간·사용량 단위, 요청·전송량과 리전별 단가 | [ELB](https://aws.amazon.com/elasticloadbalancing/pricing/), [CloudFront](https://aws.amazon.com/cloudfront/pricing/) |
| ECR | 이미지 저장 GB-월, 스캔·전송과 보존 이미지 수 | [ECR](https://aws.amazon.com/ecr/pricing/) |
| 로그·state | 수집·28일 보관 GB, 요청 수, state 버전·저장·요청량 | [CloudWatch](https://aws.amazon.com/cloudwatch/pricing/), [S3](https://aws.amazon.com/s3/pricing/) |
| 후속 영역 여유 | RDS·업무 S3·Qdrant·백업, SNS/SQS, KFP/KServe·모델, 관측·복구 실행 비용을 따로 산정 | [RDS](https://aws.amazon.com/rds/pricing/), [AWS Backup](https://aws.amazon.com/backup/pricing/), [SNS](https://aws.amazon.com/sns/pricing/), [SQS](https://aws.amazon.com/sqs/pricing/) |

합계는 각 항목의 리전·사용량별 비용과 CodeBuild·Step Functions·KMS 및 기타 비용을 더한다. NAT는 시간과 처리량 모두 비용이 발생하며 AZ 간 전송도 별도 검토한다. [NAT 과금](https://docs.aws.amazon.com/vpc/latest/userguide/nat-gateway-pricing.html)

## 쿼터와 용량 확인

| 대상 | 확인할 값 | 결과 |
| --- | --- | --- |
| EC2 CPU·GPU | On-Demand·Spot 계열별 적용 vCPU 한도, 현재 사용량과 인스턴스 공급 | 미확인 |
| VPC·IP·ENI | VPC·subnet·NAT·Elastic IP 한도, subnet 잔여 IP, 선택 인스턴스별 ENI·Pod 용량 | 미확인 |
| EKS·LB | 클러스터·NLB·대상 그룹 등 해당 리전 적용 한도와 사용량 | 미확인 |
| AZ | 선택 리전에서 계정에 제공되는 AZ와 CPU·GPU 기종별 가용성 | 미확인 |
| 예산·계정 한도 | 인프라 담당이 확인한 지출 한도 및 알림·대응 기준 | 미확인 |

사용자는 현재 AWS 계정이 비어 있고 GPU 쿼터가 없어 증설을 신청할 예정이라고 확인했다. 계정별 쿼터 수치와 신청 상태는 아직 직접 조회하지 못했다. 적용 쿼터는 AWS 기본값과 다를 수 있으므로 Service Quotas에서 계정·리전별 적용값과 사용량을 확인하고, 조회되지 않는 값은 미확인으로 남긴다. [AWS Service Quotas](https://docs.aws.amazon.com/servicequotas/latest/userguide/gs-request-quota.html)

아키텍처의 GPU Spot 경로는 GPU 개수가 아니라 인스턴스 계열별 vCPU 쿼터를 사용한다. 선택할 GPU 기종의 vCPU 수와 동시 인스턴스 수를 곱해 `ap-northeast-1`의 해당 Spot 계열 쿼터 증설값을 정한다. 기종·수량이 미정이므로 요청값은 아직 확정하지 않았다. 쿼터 증설 승인과 실제 Spot 공급 가능성은 각각 확인한다. [EC2 Spot 쿼터](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/using-spot-limits.html)

## 초과 시 대응

인프라 담당이 실제 사용량과 예측치를 검토한다. 기본 예산을 넘을 것으로 예상되면 추가 CPU·GPU 가동시간, NAT·전송 및 보관량을 먼저 산정하고, 아키텍처의 시간제 EKS 운영안과 추가 예산안을 비교한다. 시간제 전환에는 남는 영구 자원 비용과 종료·복구 검증이 포함된다. 추가 예산과 실제 운영·배포 변경은 해당 승인 절차를 따른다.

## 남은 작업

현재 AWS CLI 세션 만료로 계정의 쿼터와 사용량을 조회하지 못했다. 재인증 후 대상 계정 확인, 적용 쿼터·사용량·AZ, 승인 한도를 확인하고 기종·사용량별 도쿄 단가와 기본·상한 금액을 채운다. 이슈 #41은 미완료 상태다.
