# WhatsWeb
A websocket based messaging app: rooms and direct messages. Messages are relayed live and never stored.

Live: https://whatsweb-6a5.pages.dev

## How it runs
- This repo: Next.js static export on **Cloudflare Pages** (built from `main`). `functions/api` forwards `/api/*`
  to the backend Worker through the `BACKEND` service binding (`wrangler.toml`), so no environment variables are needed.
- [Backend](https://github.com/JulianSchwabCommits/whatsweb-backend/): Cloudflare Worker + Durable Object, accounts in Supabase.

## Develop
```bash
npm ci
npm test
# with `npm run dev` running in the backend repo:
npm run build && npx wrangler pages dev
```

## Links
- [Documentation](https://wiki.julianschwab.dev/s/41588299-ab02-47a6-b126-367913accd58)
