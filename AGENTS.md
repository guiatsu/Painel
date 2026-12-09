# Project rules

- Use the `impeccable` skill for interface design and visual QA. Preserve the selected Japanese high-density web direction while keeping normal web navigation and controls.
- Use the profile-local `ponytail` skill for coding work when available; keep changes minimal and test non-trivial money/grouping logic first.
- This phase is UI only. Do not add Supabase, APIs, Telegram listeners, authentication, or persistent storage without an explicit later-stage request.
- All sample records and amounts must be clearly marked fictitious. Never put real service/customer data or secrets in the repository.
- Keep insertion order visible; do not silently settle open product rules in `PRODUCT.md`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
