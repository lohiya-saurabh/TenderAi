# Serve TenderPulse from containers

Runs the production build on your own machine and, when you ask for it, puts it on the internet through a Cloudflare tunnel. Use this instead of the Vite dev server, which is a development tool and must never be reachable from outside.

> Built and run on an Apple silicon Mac with Docker Desktop, with a local stand-in for S3 and SQS: sign-up, login, upload, the queue and reading a PDF work. Not tested yet: real AWS, extraction with a model key, and the tunnel. Go through [Check it](#check-it) before you open the tunnel.

## How it is closed off

| Container  | Can be reached from                  | Other containers it can reach |
| ---------- | ------------------------------------ | ----------------------------- |
| `web`      | this machine (port 8080), the tunnel | `api`                         |
| `api`      | `web`, `ai`                          | `postgres`, `ai`              |
| `ai`       | `api`                                | `api`                         |
| `postgres` | `api`                                | none                          |
| `tunnel`   | Cloudflare                           | `web`                         |

`postgres` has no internet access. The others do; `api` and `ai` need it for AWS and the AI models.

`web` is nginx: it serves the built files, forwards `/api`, limits how fast one address can send requests, and hides the routes meant only for the AI service.

Two limits to know about:

- **The tunnel needs that internet access to reach Cloudflare.** Its route is set in the Cloudflare dashboard, so anyone in that account could point it at something else on this machine. Protect the account with two-factor login.
- **Anyone who can open the site can register.** To decide who gets in, put [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/) in front of the hostname and allow only the email addresses you choose.

## Set up

You need Docker with Compose (Docker Desktop, OrbStack or Colima). The AI service used about 530 MB for a one-page tender; long or scanned tenders need more, so give Docker 8 GB and raise it if `ai` keeps restarting.

In AWS you need a private S3 bucket, an ingestion queue and a completion queue that nothing else reads, and an access key that can do only this:

- on the queues: `sqs:SendMessage`, `sqs:ReceiveMessage`, `sqs:DeleteMessage`, `sqs:ChangeMessageVisibility`
- on the bucket's objects: `s3:GetObject`, `s3:PutObject`, `s3:DeleteObject`

Browsers upload tenders straight to S3, so the bucket's CORS rule must allow `PUT`, `GET` and `HEAD` from the address you use (`APP_BASE_URL`).

Run every command from this folder:

```bash
cd infrastructure/serve
```

```bash
cp env.example .env && chmod 600 .env
```

Fill in `.env`, keeping `APP_BASE_URL=http://localhost:8080` for now. Then check that nothing is missing:

```bash
docker compose config --quiet
```

## Start

```bash
docker compose up -d --build
```

The first build takes a while: the AI image downloads PyTorch and an embedding model.

## Check it

All four services should become healthy, and only `web` should show a port, on `127.0.0.1`:

```bash
docker compose ps
```

The API should answer 401, which means it is up and asks for a login:

```bash
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8080/api/v1/bids
```

The internal route should answer 404, which means nginx hides it:

```bash
curl -s -o /dev/null -w '%{http_code}\n' -X POST http://localhost:8080/api/v1/internal/extraction-completed
```

Then open <http://localhost:8080> in Chrome or Firefox, register, and upload a small tender. The progress bar should move while it is read. The database starts empty, with no demo accounts.

If something fails:

```bash
docker compose logs --tail 100 api ai web
```

## Update it on every push to `develop`

`scripts/deploy-local.sh` runs the newest pushed `develop` on this machine without AWS: `docker-compose.local.yml` adds LocalStack in place of S3 and SQS. To have a push to `develop` from this machine start it, give it a separate worktree with its own `infrastructure/serve/.env` (the AWS values can stay empty), once:

```bash
git config tenderpulse.localDeployDir /path/to/that/worktree
```

The push hook then runs it in the background, and a notification says when the new version is up or why it failed. If the build fails, the old version keeps running. Follow it with `tail -f .git/deploy-local.log`. It does not wait for CI, and merges made on GitHub do not start it: run the script by hand for those.

LocalStack keeps uploaded files in memory, so they are lost when its container restarts. Reading a tender still needs a model key in `.env`. To switch it off, run `git config --unset tenderpulse.localDeployDir`.

## Open it to the internet

You need a domain on Cloudflare.

1. In the Cloudflare dashboard, create a tunnel. Add a public hostname to it with the service `http://web:80`, and turn on "Always Use HTTPS" for the domain.
2. Add an Access policy for that hostname.
3. In `.env`, set `TUNNEL_TOKEN`, and set `APP_BASE_URL` to the public address, for example `https://tenders.example.com`. It must match exactly, or logins fail. From then on, log in through that address, not through `localhost`.
4. Add the public address to the bucket's CORS rule.
5. Start the tunnel:

```bash
docker compose --profile tunnel up -d
```

Cloudflare gives up on a request after about two minutes without an answer, so comparing a long corrigendum may fail through the tunnel.

After a reboot the app starts again with Docker, but the tunnel stays off until you run that command again.

### Without a domain

A quick tunnel gives you a temporary address. It is only good for a demo: the address changes every time and live extraction progress does not work, so reload the page to see results. `--allowed-mail` lets in only the people you name, each with a code sent by email.

```bash
docker compose run --rm tunnel tunnel --url http://web:80 --allowed-mail 'you@example.com'
```

Leave it running. Put the address it prints in `APP_BASE_URL` and in the bucket's CORS rule, then in a second terminal:

```bash
docker compose up -d api
```

## Stop

Take it off the internet but keep it running here:

```bash
docker compose --profile tunnel stop tunnel
```

Stop everything. The data is kept; adding `--volumes` would delete the database:

```bash
docker compose --profile tunnel down
```

## Update and back up

After pulling new code, run the start command again. Add `--profile tunnel` before `up` if the tunnel is on.

Back up the database to a file outside the repository:

```bash
docker compose exec -T postgres pg_dump -U tenderpulse tenderpulse_db > ~/tenderpulse-backup.sql
```

Do not load a dump of a development database here. It contains the demo accounts, whose password is public.
