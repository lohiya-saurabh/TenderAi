#!/bin/bash
# Runs inside LocalStack each time it starts: creates the bucket and the queues.
set -euo pipefail
export AWS_DEFAULT_REGION=ap-south-1

awslocal s3api create-bucket --bucket tenderpulse-local \
  --create-bucket-configuration LocationConstraint=ap-south-1
awslocal s3api put-bucket-cors --bucket tenderpulse-local --cors-configuration '{"CORSRules":[{
  "AllowedOrigins":["http://localhost:8080"],"AllowedMethods":["GET","PUT","HEAD"],
  "AllowedHeaders":["*"],"ExposeHeaders":["ETag"]}]}'
for queue in ingestion-dlq completion-dlq ingestion completion; do
  awslocal sqs create-queue --queue-name "$queue"
done
