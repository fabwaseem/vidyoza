# Vidyoza API container.
#
# Built explicitly rather than left to buildpack auto-detection because this
# service shells out to binaries: it needs ffmpeg for merging and conversion,
# and Node >= 22, without which yt-dlp cannot solve YouTube's `n` challenge and
# YouTube returns no downloadable formats at all (see BinariesService).
# Pinning them here is the difference between "works on my machine" and a
# deploy that silently loses YouTube.

FROM node:22-bookworm-slim AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH
RUN corepack enable
WORKDIR /app

# ---------------------------------------------------------------- build --
FROM base AS build

# Manifests first so the dependency layer survives source-only changes.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
RUN pnpm install --frozen-lockfile

COPY . .
# The API imports @vidyoza/shared from its dist, so shared has to build first.
RUN pnpm --filter @vidyoza/shared build && pnpm --filter @vidyoza/api build

# -------------------------------------------------------------- runtime --
FROM base AS runtime
ENV NODE_ENV=production

# ffmpeg: merging video+audio and audio conversion.
# python3: the zipimport fallback BinariesService uses when the standalone
#          yt-dlp binary cannot run (musl, unusual libc).
# ca-certificates: TLS to the platforms and to GitHub for engine downloads.
RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg python3 ca-certificates curl unzip \
    && rm -rf /var/lib/apt/lists/*

# Whole workspace is copied rather than pruned: pnpm links workspace packages
# by symlink, and re-resolving them in a slimmer runtime image reliably breaks
# @vidyoza/shared. Image size is not the constraint for this service.

COPY --from=build /app /app

# yt-dlp and ffmpeg get resolved/downloaded into here at boot; downloads land
# in DOWNLOADS_DIR. Both are ephemeral on Railway and that is fine — finished
# files expire on FILE_TTL_MINUTES anyway.
RUN mkdir -p /app/apps/api/bin /app/apps/api/downloads

# yt-dlp's proof-of-origin token plugin.
#
# Installed AFTER the COPY above: that COPY replaces /app wholesale, so
# anything written into BIN_DIR beforehand is silently discarded.
#
# YouTube refuses a growing share of videos to clients that cannot present a PO
# token, and enforces that hardest against server IP ranges — the same video a
# home connection serves is answered with "Sign in to confirm you're not a
# bot". The plugin lets yt-dlp fetch a token from a provider service; without
# it, no combination of player clients gets through.
#
# yt-dlp discovers plugins in a `yt-dlp-plugins` folder beside its executable,
# which is BIN_DIR — verified against this exact standalone build.
ARG BGUTIL_VERSION=1.3.1
RUN mkdir -p /app/apps/api/bin/yt-dlp-plugins/bgutil \
    && curl -fsSL -o /tmp/bgutil.zip \
       "https://github.com/Brainicism/bgutil-ytdlp-pot-provider/releases/download/${BGUTIL_VERSION}/bgutil-ytdlp-pot-provider.zip" \
    && unzip -q /tmp/bgutil.zip -d /app/apps/api/bin/yt-dlp-plugins/bgutil \
    && rm /tmp/bgutil.zip

WORKDIR /app/apps/api
EXPOSE 3001

# Migrations run at boot rather than in the build: the database is not reachable
# from the builder, and this keeps schema and code advancing together.
CMD ["sh", "-c", "pnpm exec prisma migrate deploy && node dist/main"]
