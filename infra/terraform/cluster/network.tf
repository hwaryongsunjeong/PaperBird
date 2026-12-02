# Foundation이 게시한 네트워크 ID만 읽는다. Foundation state를 직접 읽지 않는다.
data "aws_ssm_parameter" "vpc_id" {
  name = "/paperbird/network/vpc-id"
}

data "aws_ssm_parameter" "private_subnet_ids" {
  name = "/paperbird/network/private-subnet-ids"
}

locals {
  vpc_id             = data.aws_ssm_parameter.vpc_id.value
  private_subnet_ids = split(",", data.aws_ssm_parameter.private_subnet_ids.value)
}
