# DevBot — developer community (Telegram Mini App + web)

AI developer assistant as a Telegram Mini App. Next.js 16 · TypeScript · Tailwind v4 · shadcn/ui (Base UI flavour, hand-installed).

## Telegram-native features
- Telegram WebApp SDK: `ready/expand`, vertical-swipe lock, theme params → CSS variables (light/dark follows the client)
- Native `MainButton` / `BackButton` (web fallbacks when opened in a normal browser)
- Haptic feedback (toggle in settings), safe-area + keyboard-aware viewport (`--tg-vh`)
- Server-side `initData` HMAC validation: `POST /api/telegram/validate`
- Desktop browser renders a phone-sized preview

## Design system
Tokens live in `src/app/globals.css` (colour, typography, spacing via `--spacing`, radius, elevation, motion). Every user preference is a CSS variable / data attribute applied by `AppearanceApplier`.
- **Palette:** premium monochrome (`#09090B / #111113 / #18181B / #27272A`), restrained accent (neutral by default; blue, violet, emerald, amber, rose, custom HEX).
- **Settings → Appearance:** theme (dark / light / system / Telegram), accent, density, corner radius, motion (full / reduced / minimal), layout, background, metadata & avatars, code-block options, content width — with live preview.
- **Settings → Typography Studio:** 20 font families, separate UI / heading / body / code fonts, weight, size, heading scale, line height, letter spacing, paragraph spacing, code size, reading width, rendering, 8 presets, live preview. Fonts are loaded **on demand** (one dynamic `next/font/google` module per family; only Inter is preloaded). Preferences persist locally and sync to the user profile (`User.preferences`).
- **Shell:** adaptive — sidebar ≥ lg, docked bottom bar (Home · Explore · Create · Notifications · More) on phones / narrow Telegram windows.
- **AI Assistant:** provider-agnostic (`src/lib/ai/provider.ts`); the bundled provider is an explicitly-labelled demo, not a model.

## Channels & Telegram integration
- Anyone can create a channel (name, description, emoji; max 5 each) from **Channels → +**. Others find it via search, join, and pick it when posting (posting auto-joins). Owners/admins edit or delete it; deep link `?startapp=channel_<id>`.
- Telegram: avatar from `photo_url`, native `showPopup` confirmations, Settings button → Profile, closing confirmation while composing, post drafts in `CloudStorage`, `requestWriteAccess` + bot push messages for likes/comments/follows/solutions (`sendMessage`), invite/share via `openTelegramLink`, Add to Home Screen, `initData` HMAC validation on every API call.

## Themes, i18n, motion
- **Theme:** Auto (follows Telegram / OS), Light, Dark — switchable in Profile with a cross-fade (View Transitions API).
- **i18n:** O'zbekcha / English / Русский (`src/i18n`), detected from Telegram `language_code`, switchable at onboarding and in Profile; type-checked dictionaries.
- **Motion (framer-motion):** page transitions, shared-layout tab indicator, spring list reorder, pull-to-refresh, like burst + rolling counters, confetti, skeletons; honours `prefers-reduced-motion`.
- **shadcn/ui (Base UI):** Button, Input, Textarea, Tabs, AlertDialog, Drawer, Avatar, Badge, Skeleton, Switch, Progress, Cell/Section.

## Post editor & Markdown
- **WYSIWYG, pure Markdown underneath** (TipTap + `@tiptap/markdown`): type normal text, format via toolbar, selection bubble, right-click / long-press context menu, or `/` slash commands. The stored `body` is plain GFM Markdown.
- Write / Markdown / Preview tabs (raw source is editable and two-way synced), emoji picker, code-language Combobox, tables, task lists, images, links.
- Renderer: `react-markdown` + GFM + syntax highlighting (`components/markdown`).
- Base UI primitives with framer-motion popups: DropdownMenu, ContextMenu, Popover, Select, Combobox (single + creatable multi-tags).

## Database (Prisma Postgres / any Postgres)
Prisma 7 + `@prisma/adapter-pg`. Schema: `prisma/schema.prisma`, migrations: `prisma/migrations`.
```bash
npm run db:migrate   # prisma migrate deploy (also runs automatically in `npm run build`)
npm run db:seed      # demo channels, members, posts, events (idempotent)
```
REST API (all require Telegram `initData` header): `/api/me` (GET/PUT/PATCH/DELETE), `/api/bootstrap`,
`/api/posts` + `/api/posts/:id` (CRUD), `/api/posts/:id/comments`, `/api/comments/:id` (PATCH/DELETE),
`/api/posts/:id/like|save`, `/api/channels` (+admin CRUD), `/api/channels/:id/join`, `/api/members`, `/api/members/:id/follow`,
`/api/events` (+admin CRUD), `/api/events/:id/rsvp`.
Vercel env: `DATABASE_URL`, `TELEGRAM_BOT_TOKEN`, `NEXT_PUBLIC_BOT_USERNAME`, optional `ADMIN_TELEGRAM_IDS`.

## Run
```bash
cp .env.example .env.local   # set TELEGRAM_BOT_TOKEN
npm install && npm run dev
```
Expose over HTTPS (Vercel / `cloudflared tunnel` / ngrok), then in @BotFather: `/newapp` or set the Menu Button URL.

## UI components (`src/components/ui`)
Button, Input, Progress, Switch, Segmented (ToggleGroup), Drawer (bottom sheet), Cell/Section — built on `@base-ui/react`.
Chat replies are mocked in `src/lib/mock-ai.ts`; swap in a real LLM route.

## Telegram bot: commands, phone & location

- Webhook: `POST /api/telegram/webhook`, verified with `TELEGRAM_WEBHOOK_SECRET` or, if unset, a secret derived from the bot token. Commands: `/menu /feed /app /channels /events /nearby /profile /notifications /settings /phone /location /help`, localised uz/en/ru.
- **Automatic:** every Vercel production deploy runs `scripts/telegram-setup.mts` after the build (`postbuild`): command menus, descriptions, Mini App menu button and webhook are registered against the production URL. Only `TELEGRAM_BOT_TOKEN` is required. It never fails the build; check the build log for `[bot:setup]`.
- Manual run (e.g. from your machine): `npm run bot:setup` (uses `APP_URL` or the Vercel production URL).
- **Inline mode** (`@bot query` in any chat shares a post card): turn it on once in @BotFather → Bot Settings → Inline Mode. Deep links: `t.me/<bot>?start=post_<id>` / `channel_<id>` reply with an open button; `?startapp=post_<id>` opens the Mini App directly.
- **Phone**: Settings → Telegram calls `WebApp.requestContact`; Telegram delivers the contact to the bot, the webhook stores it only if `contact.user_id` equals the sender. The number is never returned to other users.
- **Location**: Telegram `LocationManager` (browser Geolocation fallback). Stored at ~1 km precision; others see an approximate distance only if the user enables "Show my distance". Developers → "Nearby" sorts by distance.

### Bot chat UI (lib/server/bot)

The bot works like a small app inside the chat: `/start` installs a persistent menu keyboard (Open app · Feed · Channels · Events · Nearby · Profile · Settings) and a dashboard card. Every inline button **edits the same message** (single-window navigation): feed cards with ❤️ + pagination, channel join/leave, event RSVP, alerts (mark all read), nearby people, profile stats, settings (language, bot messages, phone, location, distance sharing). Copy is uz/en/ru in `bot/strings.ts`; layouts in `bot/screens.ts`; routing in `bot/router.ts`. Push notifications are formatted cards with a deep-link button. For local tests set `TELEGRAM_API_BASE` to a mock server.
