# Vidyoza

Social media video downloader: a hardened NestJS download engine with a Next.js web app and an Electron desktop app, in one pnpm monorepo.

**Live:** https://vidyoza.vercel.app

Save video and audio from YouTube, Instagram, TikTok, X/Twitter and Facebook. Pick any quality from 4K to 144p, MP4/MKV/WebM containers, or extract audio to MP3, M4A, OPUS, WAV or FLAC with embedded cover art. Powered by [yt-dlp](https://github.com/yt-dlp/yt-dlp) and ffmpeg.

## Repository layout

```
apps/
  api/        @vidyoza/api      NestJS 11 download engine (port 3001)
  web/        @vidyoza/web      Next.js + Tailwind v4 frontend (port 3000)
  desktop/    @vidyoza/desktop  Electron app that runs yt-dlp locally
packages/
  shared/     @vidyoza/shared   platform detection, types, API contracts
```

## Features

- Paste a link, choose quality and format, watch live progress (percent, speed, ETA) over server-sent events, cancel or retry
- Quality selection 4K to 144p, container remux (MP4/MKV/WebM), audio extraction with thumbnail embedding, subtitle embedding, clip sections (`clipStart`/`clipEnd`), playlist listing
- FIFO job queue with bounded concurrency (`MAX_CONCURRENT_JOBS`); cancelling kills the yt-dlp process and removes partial files
- URI-versioned REST API (`/v2/...`) with Swagger docs, optional API keys with per-key rate limits and duration caps, constant-time admin token guard
- Hardening: helmet, strict CORS allowlist, global and per-route throttling, path-traversal-safe file serving, zod-validated env, whitelisted DTO validation, consistent JSON error envelope with request ids
- Account sign-in via Better Auth (email OTP, optional Google and GitHub) and private download history
- Per-platform SEO pages (`/youtube`, `/instagram`, `/tiktok`, `/twitter`, `/facebook`), sitemap and robots
- Storage drivers: local disk, or Cloudflare R2 / any S3-compatible bucket with presigned download URLs
- Cron cleanup of expired files, daily yt-dlp self-update, optional cookies file and proxy for hard-to-reach content

## Tech stack

NestJS 11, Prisma 7 with PostgreSQL, Next.js, React 19, Tailwind CSS v4, Motion, Better Auth, yt-dlp, ffmpeg, Electron, pnpm workspaces.

## Quick start

Requires Node 22+, pnpm and a PostgreSQL database.

```bash
pnpm install
cp apps/api/.env.example apps/api/.env      # set DATABASE_URL at minimum
pnpm --filter @vidyoza/api prisma:migrate   # first run: create the schema
pnpm dev                                    # API + web together
```

- Web: http://localhost:3000
- API: http://localhost:3001 (Swagger at `/docs` in development)

On first boot the API downloads matching `yt-dlp` and `ffmpeg` binaries into `apps/api/bin` (a system ffmpeg is used when present). YouTube needs a JavaScript runtime for its challenge, which is why Node 22+ is required.

Other scripts: `pnpm build`, `pnpm typecheck`, `pnpm dev:desktop`, `pnpm build:desktop`.

## Configuration

Full list with comments in [`apps/api/.env.example`](apps/api/.env.example). The ones you will touch first:

| Variable | App | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | api | PostgreSQL connection string (required) |
| `ALLOWED_ORIGINS` | api | Comma-separated CORS allowlist |
| `FRONTEND_SECRET` | api | Shared secret proving a request came through the web proxy; equals `API_PROXY_SECRET` |
| `ADMIN_TOKEN` | api | Enables `/v2/admin/*` (key management, history) |
| `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` | api | Session signing secret and public frontend origin |
| `STORAGE_DRIVER` | api | `local` or `r2` |
| `YTDLP_POT_BASE_URL` | api | Optional proof-of-origin token provider for YouTube |
| `API_URL` | web | Where the Next rewrites proxy `/api/*` to |
| `API_PROXY_SECRET` | web | Added server-side as `x-frontend-key` |
| `NEXT_PUBLIC_SITE_URL` | web | Public site origin for metadata and sitemap |

## Deploy

- **API**: the root `Dockerfile` (Node 22, ffmpeg, bgutil PO-token plugin) with `railway.toml`; it runs `prisma migrate deploy` then starts the server. Health check at `/v2/health`. Any container host with Postgres works.
- **Web**: Vercel, project root `apps/web` (see `apps/web/vercel.json`), with `API_URL` pointing at the deployed API.

## Legal

Download only content you own or are licensed to save, and respect each platform's terms of service and creators' rights.

## License

[MIT](LICENSE)

Built by [Waseem Anjum](https://fabwaseem.com). Related: [Snagbox](https://github.com/fabwaseem/snagbox), a downloader REST API, and [Reelspan](https://reelspan.com) for scheduling social posts.
