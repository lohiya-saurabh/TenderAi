# Deployment

Production runs on AWS in `ap-south-1` (Mumbai). Infrastructure is Terraform under `infrastructure/terraform/`; delivery is GitHub Actions (`.github/workflows/`). The services and data flow are described in [ARCHITECTURE.md](ARCHITECTURE.md).

## 1. AWS topology

```
CloudFront ──► S3 (web SPA)
ALB (HTTP) ──► ECS Fargate: API service ──► RDS PostgreSQL 16 (isolated subnets, KMS)
                    │  ▲                 ──► S3 tenant vault (KMS, TLS-only, versioned)
                    ▼  │ SQS (KMS)
               ECS Fargate: AI worker service
```

| Terraform module | Creates                                                                                                                                                        |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `vpc`            | VPC with public, private-app and isolated-db subnets; NAT gateway; S3 gateway endpoint; DB subnet group                                                        |
| `security`       | KMS keys (RDS, S3, SQS, Secrets Manager); `app_secrets` secret; security groups for ALB, API, AI worker and RDS; ECS execution role and per-service task roles |
| `rds`            | PostgreSQL 16.4 with a pg16 parameter group, a generated master password, and a `DATABASE_URL` secret                                                          |
| `s3`             | `tenant_vault` bucket (versioning, SSE-KMS, public access blocked, lifecycle, TLS-only policy) and `web_spa` bucket                                            |
| `sqs`            | Ingestion queue and its DLQ                                                                                                                                    |
| `ecs`            | Cluster, ALB, API target group and listener, CloudWatch log groups, task definitions and services                                                              |

**ECS sizing.** The API task gets 0.5 vCPU and 1 GB; the AI worker task gets 1 vCPU and 2 GB, for Docling and OCR.

| Environment (`environments/`) | RDS           | Multi-AZ | API / worker tasks                                                                             |
| ----------------------------- | ------------- | -------- | ---------------------------------------------------------------------------------------------- |
| `dev`                         | db.t4g.micro  | no       | 1 / 1                                                                                          |
| `staging`                     | db.t4g.small  | yes      | 2 / 2                                                                                          |
| `prod`                        | db.t4g.medium | yes      | 2 / 2                                                                                          |
| `local`                       | —             | —        | Only an S3 bucket, an SQS queue with DLQ and an IAM user, for running locally against real AWS |
| `gcp-local`                   | —             | —        | GCS bucket, Pub/Sub topics and subscriptions, service account (GCP adapters, see §4)           |

**Configuration in ECS.**

- The API task gets `NODE_ENV`, `PORT=3000`, `DATABASE_SSL=verify-full` and `DATABASE_SSL_CA_FILE=/app/certs/rds-global-bundle.pem`. The CA bundle is baked into `apps/api/Dockerfile`.
- `DATABASE_URL` and `APP_SECRETS` come from Secrets Manager.
- The AI worker gets `ENVIRONMENT`, `AWS_REGION` and `APP_SECRETS`.

```bash
cd infrastructure/terraform/environments/prod
terraform init
terraform plan
terraform apply
```

## 2. CI/CD

`.github/workflows/ci-cd.yml` runs on pushes and pull requests to `develop`, `main` and `production`. **Only a push to `production` touches AWS, and only while the repository variable `AWS_DEPLOY_ENABLED` is `true`**; `develop` and `main` are checked and nothing more. The variable is unset by default, so `production` holds a ready setup without deploying it. Before turning it on (GitHub → Settings → Secrets and variables → Actions → Variables), go through §5. Each change is tested once, on `develop`: stages 1–5 skip a pull request into `main` or `production`, and stage 0b lets a push to them skip the stages too when it is safe (see below).

| Stage             | What                                                                                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 0. Branch policy  | A PR into `main` must come from `develop`, and one into `production` from `main`. A push to `production` fails unless its code is already on `main`    |
| 0b. Reuse checks  | On a push to `main` or `production`: whether the same code already passed stages 1–5                                                                   |
| 1. Lint           | Prettier check, ESLint in every workspace, ruff                                                                                                        |
| 2. Type-check     | Shared packages build, then `tsc --noEmit` in every workspace                                                                                          |
| 3. Tests          | API, web and AI test suites                                                                                                                            |
| 4. AI regressions | AI evaluation and security regression tests                                                                                                            |
| 5. Security audit | Dependency audits and Gitleaks                                                                                                                         |
| 6a / 6b           | Build the web SPA, and build and push Docker images (web Nginx, API, AI worker) to ECR. Push to `production` only, when `AWS_DEPLOY_ENABLED` is `true` |
| 7. Deploy         | Push to `production` only, when `AWS_DEPLOY_ENABLED` is `true`; uses the `production` environment                                                      |

**Stage 0b.** A push to `main` or `production` skips stages 1–5 only when its code is identical to a commit that has a successful `ci-cd.yml` push run on `develop` or `main`: the pushed commit itself, the commit it merged, or the one that merged in turn. A squash or rebase merge, a direct push, or code whose run failed or never finished runs the full checks first. Build (6a/6b) never starts after a failed or cancelled check.

**AI worker image.** `apps/ai/Dockerfile` installs CPU-only `torch`/`torchvision` from the PyTorch index before `requirements.txt`, so docling does not pull PyPI's default CUDA build (about 3 GB of GPU libraries Fargate cannot use; wheels drop from ~3.4 GB to ~0.5 GB). Stage 4 installs the same CPU build, then `requirements-dev.txt` (runtime plus pytest and ruff, which stay out of the image). For a GPU host (ECS on EC2 GPU instances; Fargate has no GPU), build with `--build-arg TORCH_VARIANT=cu128` or another CUDA variant: docling uses the GPU when torch sees one, while fastembed stays on CPU. Each image in 6b keeps its own GitHub Actions build cache (`scope` = the matrix id), so an unchanged dependency layer is reused instead of rebuilt.

Stage 7 assumes an AWS role through GitHub OIDC (no static keys), then:

1. syncs the SPA to S3 and invalidates CloudFront (the bucket and its policy come from infrastructure, not from CI);
2. registers the API and AI worker task definitions pinned to the commit's image tag and updates both services with the ECS deployment circuit breaker on (rollback enabled);
3. follows the deployment it started on each service until ECS reports it `COMPLETED`. A `FAILED` rollout, one rolled back or replaced, or one not done within 20 minutes fails the job and prints the service events and why the last tasks stopped;
4. runs smoke tests against the `PRODUCTION_URL` repository variable: the web origin must serve the SPA and an unauthenticated `GET /api/v1/bids` (on `VITE_API_URL` when set, else the web origin) must return 401. Without `PRODUCTION_URL` the smoke tests are skipped with a warning on the run.

No step ignores an error: a deploy that does not reach healthy tasks is a red run.

**API address of the SPA.** Set the `VITE_API_URL` repository variable to the API's origin (for example `https://api.example.com`, no path) whenever the web origin does not forward `/api` to the API. An S3 website cannot: it answers a `POST` with 405. The value is baked in when stage 6a builds the SPA, so changing it needs a new build. Left empty, the SPA calls `/api/v1` on its own origin, which is what the nginx setups and the Vite dev server expect. When the variable is empty, `window.__API_BASE_URL__`, set by a script in `index.html` before the bundle, is used instead. Code must read the variable as the literal `import.meta.env.VITE_API_URL` (`apps/web/src/api/client.ts`): Vite does not replace it through an alias.

`playwright.yml` runs the browser tests on PRs into `develop` and pushes to `develop` (not on `main`, which only receives code that passed there) and uploads the report. Branch protection and the OIDC role are set up with `scripts/setup-github-branch-rules.sh` and `scripts/setup-aws-github-oidc-role.sh`.

**Branching.** Work lands on `develop`; `main` is only ever a merge from `develop`, and `production` only ever a promotion of `main` (see [CONTRIBUTING.md](../CONTRIBUTING.md)). A push to `develop` can also update containers on your own machine, without AWS ([`infrastructure/serve`](../infrastructure/serve/README.md)). To promote `main` (this deploys only when `AWS_DEPLOY_ENABLED` is `true`):

```bash
git fetch origin && git push origin origin/main:production
```

**Local containers.** `docker compose up` builds the three services, plus Postgres and LocalStack. The API and worker read the same `.env` and `apps/ai/.env` as `npm run dev`; only the in-network addresses (`DATABASE_URL`, `AI_ENGINE_URL`, `API_GATEWAY_URL`) are overridden.

This setup is for development only: it publishes Postgres, the API and the worker on every network interface and has a default database password.

**Serving from your own machine.** [`infrastructure/serve`](../infrastructure/serve/README.md) runs the production build in containers, with nginx as the only published port (`127.0.0.1:8080`) and an optional Cloudflare tunnel in its own container. Use it, never the Vite dev server, when anyone else needs to reach the app. It mounts its own nginx config (the `/api` proxy, request limits, blocked internal routes) over the one in the web image and has its own `.env`.

**Build context.** The root `.dockerignore` leaves out everything except `package*.json`, `packages/` and `apps/`, and drops `.env` files, keys and local data inside those. A Dockerfile that copies another top-level path needs it added there.

## 3. Database in AWS

- **Migrations** run on API startup under an advisory lock, so a rolling deploy with several tasks is safe (see [DATABASE.md](DATABASE.md) §2).
- **Backups and multi-AZ** follow the RDS settings per environment.

## 4. GCP adapters

The API and the worker also ship Google Cloud adapters: GCS storage (`GcsStorageService`), Pub/Sub job queues (`GcpPubSubJobQueue`) and a Pub/Sub completion publisher. They are selected when `GCS_BUCKET_NAME` or the `GCP_PUBSUB_*` settings are present. `environments/gcp-local` provisions what a developer needs to run against GCP. No production GCP environment exists; [ADR 0014](adr/0014-cloud-agnostic-ports-and-gcp-implementation.md) records why the ports exist.

## 5. Before `main` is promoted to `production`

The application has moved ahead of the infrastructure. These must be done, or explicitly accepted, before the next production deploy:

| Gap                                                      | Detail                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Production database (blocks every deploy)                | The API exits at startup without `DATABASE_URL`. `infrastructure/ecs/tenderpulse-api-task.json` reads it from the `DATABASE_URL` key of the `tenderpulse/production/api` secret, so create the PostgreSQL 16 database on RDS, let the API's security group reach it, and add that key first. The API version from before 27 October keeps its data inside its container: copy out anything needed, because replacing or restarting that task deletes it |
| `terraform apply` not run for the RDS/ECS changes        | The move from PGlite to RDS (Secrets Manager `DATABASE_URL`, `verify-full` TLS) exists only in code                                                                                                                                                                                                                                                                                                                                                     |
| Completion queue missing from Terraform                  | The `sqs` module creates only the ingestion queue and its DLQ. The completion queue and its DLQ (`AWS_SQS_COMPLETION_QUEUE_URL`, `AWS_SQS_COMPLETION_DLQ_URL`) are needed by both services. Today only the hand-made dev queues exist                                                                                                                                                                                                                   |
| Queue, bucket and provider settings not wired into ECS   | The task definitions set no queue URLs, bucket name, `INTERNAL_SERVICE_KEY` or LLM provider keys as individual variables, and `APP_SECRETS` is passed as one opaque value                                                                                                                                                                                                                                                                               |
| Production completion consumer and `QUEUE_PROVIDER=mock` | The production completion consumer does not honour `QUEUE_PROVIDER=mock`                                                                                                                                                                                                                                                                                                                                                                                |
| CloudFront not in Terraform                              | The deploy job invalidates a distribution id taken from repository variables, but no Terraform module creates it                                                                                                                                                                                                                                                                                                                                        |
| HTTP-only ALB listener                                   | No HTTPS listener or certificate is defined                                                                                                                                                                                                                                                                                                                                                                                                             |
