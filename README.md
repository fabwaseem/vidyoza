# Vidyoza v2

A complete rewrite of the social media video downloader as a production-ready **pnpm monorepo**: a hardened NestJS download engine and a cinematic, animated Next.js frontend.

Save video & audio from **YouTube, Instagram, TikTok, X/Twitter and Facebook** — every quality from 4K to 144p, MP4/MKV/WebM containers, and audio extraction to MP3/M4A/OPUS/WAV/FLAC with embedded cover art.

## Workspace layout

```
├── apps/
│   ├── api/        @vidyoza/api  — NestJS 11 download engine (port 3001)
│   └── web/        @vidyoza/web  — Next.js 15 + Tailwind v4 frontend (port 3000)
└── packages/
    └── shared/     @vidyoza/shared — platform detection, types, API contracts
```

## Quick start

```bash
pnpm install
pnpm --filter @vidyoza/api prisma:migrate   # first run only — creates the SQLite DB
pnpm dev                                    # runs API + web concurrently
```

- Web: http://localhost:3000
- API: http://localhost:3001 (Swagger docs at `/docs`)

On first boot the API automatically downloads matching `yt-dlp` and `ffmpeg` binaries into `apps/api/bin` (system ffmpeg is used when available).

## API v2 highlights

| Area | Details |
| --- | --- |
| Routes | URI-versioned (`/v2/...`): `media/info`, `media/playlist`, `downloads` (create/get/cancel), `downloads/:id/events` (SSE), `files/:filename`, `health`, `admin/*` |
| Jobs | FIFO queue with bounded concurrency (`MAX_CONCURRENT_JOBS`), live SSE progress (percent, speed, ETA), cancellation kills the yt-dlp process and cleans partials |
| Features | Quality selection 4K→144p, container remux (MP4/MKV/WebM), audio extraction with thumbnail embedding, subtitle embedding, clip sections (`clipStart`/`clipEnd`), playlist listing |
| Security | helmet, strict CORS allowlist, global + per-route throttling, optional API keys with per-key rate limits & duration caps (`REQUIRE_API_KEY`), constant-time admin token guard, path-traversal-safe file serving, validated env (zod), whitelisted DTO validation |
| Errors | Global exception filter → consistent JSON envelope with machine-readable `code`, request-id tracing, friendly yt-dlp error mapping |
| Data | Prisma 7 + PostgreSQL via the `@prisma/adapter-pg` driver adapter; CLI config in `apps/api/prisma.config.ts`, client generated to `src/generated/prisma`. Set `DATABASE_URL` before booting — there is no fallback |
| Housekeeping | Cron sweeps expired files (TTL `FILE_TTL_MINUTES`), marks jobs `EXPIRED`, removes orphans/partials |

Configuration lives in [apps/api/.env.example](apps/api/.env.example).

## Web v2 highlights

- Paper/Ink/Ember palette with a CSS-only animated shader field (drifting colour masses, fluted-glass refraction, film grain) behind a centred, input-first hero
- Urbanist display type over Manrope body copy, with Geist Mono for figures
- Motion everywhere: lenis smooth scrolling, magnetic buttons, word-by-word headline reveals, text-roll buttons, scroll reveals — all `prefers-reduced-motion` aware
- Full downloader flow: paste → media card with quality/format pickers → live SSE progress with speed/ETA → save file, with cancel & retry
- Per-platform pages (`/youtube`, `/instagram`, `/tiktok`, `/twitter`, `/facebook`) statically generated with SEO metadata, sitemap and robots
- Private local download history (`/downloads`) with expiry awareness
- API proxied through Next rewrites (`/api/*` → API) — no CORS, SSE included

## Production notes

- Build everything: `pnpm build` (shared → api → web)
- API: `pnpm --filter @vidyoza/api prisma:deploy && pnpm --filter @vidyoza/api start:prod`
- Web: `pnpm --filter @vidyoza/web start` with `API_URL` pointing at the API
- Set `ALLOWED_ORIGINS`, `ADMIN_TOKEN`, and optionally `REQUIRE_API_KEY=true` + provisioned keys (`POST /v2/admin/keys`)
- Optional `COOKIES_FILE` (Netscape format) helps with age-gated/rate-limited content

## Legal

Download only content you own or are licensed to save. Respect each platform's terms of service and creators' rights.
