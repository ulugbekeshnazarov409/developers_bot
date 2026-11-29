# Security notes

## Secrets
- `.env.local` / `.env*` are git-ignored (only `.env.example` is tracked). Never commit credentials.
- **Rotation required:** an earlier commit (`91d1cb6`, "Add .env.local…") added `.env.local` to this repository,
  and the bot token and database URL were also pasted into chat. They remain in git history even though the file is
  no longer tracked. Rotate them:
  1. Telegram: @BotFather → `/revoke` → put the new token in the hosting provider's environment variables.
  2. Prisma Postgres: rotate the database credentials, update `DATABASE_URL` on the host.
  If the repository ever becomes public, also purge history (`git filter-repo`) after rotating.

## Authentication
- Every API route calls `requireUser()`: Telegram `initData` is verified server-side (HMAC-SHA256 with the bot token, 24h freshness).
- The dev-only `x-dev-user` header is accepted only when `NODE_ENV !== "production"` or `ALLOW_DEV_AUTH=true` — never set that in production.
- All request bodies are validated with zod; authorization (author/owner/admin) is enforced on the server.
- User preferences are stored as validated JSON (`prefsSchema`), never trusted raw.
