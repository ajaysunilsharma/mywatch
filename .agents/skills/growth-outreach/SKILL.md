---
name: growth-outreach
description: Researches watch communities, posts value-first content on Reddit/Instagram, and sends B2B/YouTuber partnership emails. Use during the growth phase of the daily entrepreneur loop.
---

# Growth & Outreach Execution

## Step 1: Check CRM & Market Balance
1. Read `entrepreneur/outreach_crm.csv` and `entrepreneur/state.md`.
2. Enforce the **50/50 India vs. Global split** based on the last 5 logged actions.

## Step 2: Community Discovery & Drafts (Max 2 posts/comments per day)
- Use the browser subagent (read-only research) to find active watch discussions on Reddit (e.g., r/Watches, r/WatchesIndia, r/MicrobrandWatches) or Instagram.
- **Anti-Spam Rule:** Never drop a bare link or violate subreddit self-promo rules. Lead with a specific, debatable leaderboard insight (e.g., *"Best sub-₹50k automatic diver by lume + movement"* or *"Top GMTs under $1,500"*). Mention ApexDial naturally only where helpful.
- **Draft-First Gate:** Save the thread URLs and 1–2 ready-to-post value-first comments into `entrepreneur/outreach_drafts.md` for founder sign-off (post only after explicit approval from an authentic logged-in account — never bypass CAPTCHAs or automod filters). Log status/URL/angle in `entrepreneur/outreach_crm.csv`.

## Step 3: Creator & B2B Partnerships (Max 3 emails per day)
- **Target Pool:**
    - *India:* The Indian Watch Reviewer, Kunal Malhotra Reviews, Watchgyan Hindi, Indian microbrands (e.g., Jaipur Watch Company, Bangalore Watch Company, Argos, Delhi Watch Company).
    - *Global:* Realistic mid-size creators (10k–100k subs, e.g., Ben's Watch Club, Just One More Watch), stretch targets (Teddy Baldassarre, Nico Leonard), microbrands, and watch strap/accessory makers.
- **Value-Exchange Pitch:** Propose embedding their review videos directly onto relevant watch pages (`youtubeUrl`) and custom leaderboards in exchange for a shoutout or description link — or pitch a behind-the-scenes B2B sponsorship once traffic justifies it.
- Keep emails under 120 words, personalized to a recent video/release. **Draft** them into `entrepreneur/outreach_drafts.md` for founder sign-off (do not cold-blast via `send_email.py` — that script is for the daily founder digest). Log status in `entrepreneur/outreach_crm.csv`.