# User Feedback & Feature Queue

## Priority Queue (Pre-Seeded)
- [ ] **On-Site Feedback Widget:** Lightweight button/modal to capture feature requests and bug reports directly instead of manual DMs.

## Inbox (Raw DMs / Comments)
<!-- Paste raw user messages below with date -->

## Shipped to `develop`
- [x] **Geo-IP Filter Toggle** (`157f1f6`, 2026-12-24) — added `GET /api/meta/geo` reading Cloudflare's `CF-IPCountry` header (zero-cost, no external API, `Cache-Control: no-store`) with browser timezone fallback. Defaults bare `/` to **India Favorites + `₹ INR`** for Indian visitors and **All Icons + `$ USD`** globally, while always preserving explicit user currency picks.
<!-- Agent moves completed items here with commit hash and date -->