# CodeBuild apply 검증이 끝나면 이 시험 전용 구성을 제거한다.
variable "codebuild_validation_ec2" {
  description = "CodeBuild apply 검증용 EC2를 일시 생성할 때만 true"
  type        = bool
  default     = false
}

data "aws_vpc" "codebuild_validation_default" {
  count   = var.codebuild_validation_ec2 ? 1 : 0
  default = true
}

data "aws_subnets" "codebuild_validation_default" {
  count = var.codebuild_validation_ec2 ? 1 : 0
  filter {
    name   = "vpc-id"
    values = [data.aws_vpc.codebuild_validation_default[0].id]
  }
  filter {
    name   = "default-for-az"
    values = ["true"]
  }
}

data "aws_ssm_parameter" "codebuild_validation_ami" {
  count = var.codebuild_validation_ec2 ? 1 : 0
  name  = "/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64"
}

data "aws_security_group" "codebuild_validation_default" {
  count  = var.codebuild_validation_ec2 ? 1 : 0
  name   = "default"
  vpc_id = data.aws_vpc.codebuild_validation_default[0].id
}

resource "aws_instance" "codebuild_validation" {
  count                       = var.codebuild_validation_ec2 ? 1 : 0
  ami                         = data.aws_ssm_parameter.codebuild_validation_ami[0].value
  instance_type               = "t3.nano"
  subnet_id                   = sort(data.aws_subnets.codebuild_validation_default[0].ids)[0]
  vpc_security_group_ids      = [data.aws_security_group.codebuild_validation_default[0].id]
  associate_public_ip_address = false

  metadata_options {
    http_tokens = "required"
  }

  root_block_device {
    encrypted             = true
    delete_on_termination = true
  }

  tags = {
    Name = "paperbird-codebuild-apply-validation"
  }
}
