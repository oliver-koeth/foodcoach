output "api_invoke_url" {
  description = "Default API Gateway invoke URL"
  value       = aws_apigatewayv2_stage.this.invoke_url
}

output "custom_domain_url" {
  description = "Custom domain URL"
  value       = "https://${local.full_domain}"
}

output "lambda_function_name" {
  value = aws_lambda_function.proxy.function_name
}
