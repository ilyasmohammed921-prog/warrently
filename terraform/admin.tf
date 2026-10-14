
# IAM role for the EKS administrator EC2
resource "aws_iam_role" "eks_admin" {
  name = "${var.project_name}-${var.environment}-eks-admin-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Principal = {
        Service = "ec2.amazonaws.com"
      }
      Action = "sts:AssumeRole"
    }]
  })

  tags = {
    Project     = var.project_name
    Environment = var.environment
    ManagedBy   = "Terraform"
  }
}

# Allow secure management through AWS Systems Manager
resource "aws_iam_role_policy_attachment" "eks_admin_ssm" {
  role       = aws_iam_role.eks_admin.name
  policy_arn = "arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore"
}

resource "aws_iam_instance_profile" "eks_admin" {
  name = "${var.project_name}-${var.environment}-eks-admin-profile"
  role = aws_iam_role.eks_admin.name
}

# Security group for the administrator host
resource "aws_security_group" "eks_admin" {
  name_prefix = "${var.project_name}-eks-admin-"
  description = "Security group for private EKS administration host"
  vpc_id      = module.vpc.vpc_id

  egress {
    description = "Allow outbound traffic for SSM and EKS API access"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name        = "${var.project_name}-${var.environment}-eks-admin-sg"
    Project     = var.project_name
    Environment = var.environment
    ManagedBy   = "Terraform"
  }
}

# Find the latest Amazon Linux 2023 x86_64 AMI
data "aws_ami" "amazon_linux_2023" {
  most_recent = true
  owners      = ["amazon"]

  filter {
    name   = "name"
    values = ["al2023-ami-2023.*-x86_64"]
  }

  filter {
    name   = "architecture"
    values = ["x86_64"]
  }

  filter {
    name   = "state"
    values = ["available"]
  }
}

# Private EKS administration instance
resource "aws_instance" "eks_admin" {
  ami                         = data.aws_ami.amazon_linux_2023.id
  instance_type               = "t3.small"
  subnet_id                   = module.vpc.private_subnets[0]
  vpc_security_group_ids      = [aws_security_group.eks_admin.id]
  iam_instance_profile        = aws_iam_instance_profile.eks_admin.name
  associate_public_ip_address = false

  metadata_options {
    http_endpoint = "enabled"
    http_tokens   = "required"
  }

  root_block_device {
    volume_type           = "gp3"
    volume_size           = 20
    encrypted             = true
    delete_on_termination = true
  }

  tags = {
    Name        = "${var.project_name}-${var.environment}-eks-admin"
    Project     = var.project_name
    Environment = var.environment
    ManagedBy   = "Terraform"
  }
}
