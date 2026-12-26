#!/usr/bin/env bash
# ==============================================================================
# Runs the newest pushed develop in containers on this machine, at http://localhost:8080.
#
# .githooks/pre-push starts it after a push to develop, once this is set (one time):
#   git config tenderpulse.localDeployDir /path/to/a/separate/worktree
# By hand:  scripts/deploy-local.sh
#
# The worktree is moved to the deployed commit, so do not edit code in it. It needs its own
# infrastructure/serve/.env. If a build fails, the containers already running are left alone.
# ==============================================================================
set -euo pipefail

# Git sets GIT_DIR and friends for hooks; they would point the commands below at the wrong place.
# shellcheck disable=SC2046
unset $(git rev-parse --local-env-vars)
cd "$(dirname "$0")/.."
export PATH="$HOME/.docker/bin:/usr/local/bin:/opt/homebrew/bin:$PATH"

expected="${1:-}" # the commit being pushed, when started by the hook
dir="$(git config tenderpulse.localDeployDir || true)"
state="$(git rev-parse --path-format=absolute --git-common-dir)"
lock="$state/deploy-local.lock"

say() { echo "[$(date '+%H:%M:%S')] $*"; }
notify() {
  say "$1"
  if command -v osascript >/dev/null; then
    osascript -e "display notification \"$1\" with title \"TenderPulse local\"" >/dev/null 2>&1 || true
  fi
}
fail() {
  notify "Local deploy failed: $1"
  exit 1
}

[ -n "$dir" ] || fail "tenderpulse.localDeployDir is not set"
[ -f "$dir/infrastructure/serve/.env" ] || fail "no .env in $dir/infrastructure/serve"
docker info >/dev/null 2>&1 || fail "Docker is not running"

# The hook runs before the push itself, so wait until GitHub has the commit.
if [ -n "$expected" ]; then
  for _ in $(seq 1 60); do
    [ "$(git ls-remote origin refs/heads/develop | cut -f1)" = "$expected" ] && break
    sleep 2
  done
  [ "$(git ls-remote origin refs/heads/develop | cut -f1)" = "$expected" ] ||
    { say "develop on GitHub is not $expected: the push failed or a newer one replaced it."; exit 0; }
fi

# One deploy at a time. A later push waits here, then deploys whatever is newest.
while ! mkdir "$lock" 2>/dev/null; do
  owner="$(cat "$lock/pid" 2>/dev/null || true)"
  if [ -n "$owner" ] && ! kill -0 "$owner" 2>/dev/null; then
    rm -f "$lock/pid" && rmdir "$lock" 2>/dev/null || true # left by a deploy that was killed
    continue
  fi
  sleep 3
done
echo $$ >"$lock/pid"
trap 'rm -f "$lock/pid"; rmdir "$lock" 2>/dev/null || true' EXIT

git fetch -q origin develop
sha="$(git rev-parse origin/develop)"
short="${sha:0:7}"

[ -z "$(git -C "$dir" status --porcelain)" ] || fail "$dir has uncommitted changes"
git -C "$dir" checkout -q --detach "$sha"
cd "$dir/infrastructure/serve"

# Made-up values for LocalStack. They take priority over .env, so real AWS is never used here.
export AWS_REGION=ap-south-1 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test
export AWS_S3_BUCKET=tenderpulse-local
queues=http://s3.localhost:4580/000000000000
export AWS_SQS_INGESTION_QUEUE_URL=$queues/ingestion AWS_SQS_COMPLETION_QUEUE_URL=$queues/completion
export AWS_SQS_DLQ_URL=$queues/ingestion-dlq AWS_SQS_COMPLETION_DLQ_URL=$queues/completion-dlq
export APP_BASE_URL=http://localhost:8080
compose() { docker compose -f docker-compose.yml -f docker-compose.local.yml "$@"; }

say "Building $short"
compose build || fail "$short did not build; the previous version is still running"
say "Starting $short"
compose up -d --wait --wait-timeout 300 || fail "$short did not become healthy"

status="$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 http://localhost:8080/api/v1/bids || true)"
[ "$status" = 401 ] || fail "$short answers $status where 401 is expected"

# Old builds of these images only; nothing in use and no data.
docker image prune -f --filter label=com.docker.compose.project=tenderpulse-serve >/dev/null || true
notify "$short is running at http://localhost:8080"
