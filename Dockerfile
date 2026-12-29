FROM node:24-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg fonts-liberation \
    && rm -rf /var/lib/apt/lists/*

# Keep FFmpeg's automatic thread count consistent across build and runtime hosts.
RUN printf '#!/bin/sh\nexec /usr/bin/ffmpeg -cpucount 2 "$@"\n' > /usr/local/bin/ffmpeg \
    && chmod 0755 /usr/local/bin/ffmpeg

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY *.mjs ./
COPY speech/mix.mjs ./speech/
COPY films/paper-lantern/ ./films/paper-lantern/

# Make a validated Preview available even after the worker's temporary disk is reset.
ENV HOOKMOTION_ENCODER=software HOOKMOTION_PREVIEW_ONLY=1 MALLOC_ARENA_MAX=2
RUN HOOK_OUTPUT=/app/picture.mp4 node --expose-gc --max-old-space-size=96 render.mjs --film films/paper-lantern/story.json
ENV HOOKMOTION_PICTURE_MASTER=/app/picture.mp4
RUN node paper-lantern.mjs /tmp/baseline \
    && mv /tmp/baseline/Paper-Lantern-Preview.mp4 /app/baseline.mp4 \
    && rm -rf /tmp/baseline

ENV HOOKMOTION_BIND=0.0.0.0 \
    HOOKMOTION_BASELINE_PREVIEW=/app/baseline.mp4
USER node
EXPOSE 8787
CMD ["node", "remote-mcp.mjs"]
