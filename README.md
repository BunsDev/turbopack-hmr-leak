# Turbopack dev server: closed HMR subscriptions keep their memory

Minimal reproduction, tested with `next@16.6.0-canary.35` (pinned in the lockfile) on macOS arm64, Node 24.22.0.

`next.config.mjs` sets `turbopackFileSystemCacheForDev: false`.

## Run

```bash
npm ci
npm run dev -- -p 4900
```

In a second terminal, in this folder:

```bash
node repro.mjs "$(lsof -nP -iTCP:4900 -sTCP:LISTEN -t | head -1)" 4900
```

`repro.mjs` opens an HMR WebSocket, subscribes to the page's chunks, closes it, and repeats, printing the server's memory after each round. It reads `footprint` on macOS and falls back to RSS elsewhere (only macOS has been tested).

## Result

| Sockets opened and closed | Memory footprint |
|---|---|
| Start | 398 MB |
| 500, no subscriptions | 375 MB |
| 1,500 with subscriptions | 1,051 MB |
| 3,000 | 1,748 MB |
| 4,500 | 2,411 MB |
| 6,000 | 3,056 MB |
| 7,500 | 3,751 MB |
| 9,000 | 4,413 MB |

Expected: closing a subscription releases its memory.

Deleting `next.config.mjs` tests the default, with the cache on. There, memory rose and partly fell again instead of growing steadily.
