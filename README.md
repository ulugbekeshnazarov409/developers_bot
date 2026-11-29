# DevBot — Telegram Mini App

AI developer assistant as a Telegram Mini App. Next.js 16 · TypeScript · Tailwind v4 · shadcn/ui (Base UI flavour, hand-installed).

## Telegram-native features
- Telegram WebApp SDK: `ready/expand`, vertical-swipe lock, theme params → CSS variables (light/dark follows the client)
- Native `MainButton` / `BackButton` (web fallbacks when opened in a normal browser)
- Haptic feedback (toggle in settings), safe-area + keyboard-aware viewport (`--tg-vh`)
- Server-side `initData` HMAC validation: `POST /api/telegram/validate`
- Desktop browser renders a phone-sized preview

## Run
```bash
cp .env.example .env.local   # set TELEGRAM_BOT_TOKEN
npm install && npm run dev
```
Expose over HTTPS (Vercel / `cloudflared tunnel` / ngrok), then in @BotFather: `/newapp` or set the Menu Button URL.

## UI components (`src/components/ui`)
Button, Input, Progress, Switch, Segmented (ToggleGroup), Drawer (bottom sheet), Cell/Section — built on `@base-ui/react`.
Chat replies are mocked in `src/lib/mock-ai.ts`; swap in a real LLM route.
