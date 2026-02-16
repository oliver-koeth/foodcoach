variable "region" {
  description = "AWS region for Lambda/API Gateway/ACM"
  type        = string
  default     = "us-east-1"
}

variable "root_domain" {
  description = "Existing Route53 hosted zone root domain"
  type        = string
  default     = "tcfix.me"
}

variable "subdomain" {
  description = "Subdomain to expose API"
  type        = string
  default     = "meals"
}

variable "google_api_key" {
  description = "Optional server-side Google API key fallback"
  type        = string
  default     = ""
  sensitive   = true
}

variable "lambda_zip_path" {
  description = "Path to packaged Lambda zip"
  type        = string
  default     = "../../build/lambda/google-sheets-proxy.zip"
}
