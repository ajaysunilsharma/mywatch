---
name: product-iteration
description: Evaluates user feedback from feedback_log.md, prioritizes one sustainable feature or bugfix, codes it, and deploys to the develop branch. Use during the product phase of the daily loop.
---

# Product Iteration & Develop Deployment

## Step 1: Triage Feedback
1. Read `entrepreneur/feedback_log.md` and `entrepreneur/state.md`.
2. Evaluate items through two lenses: **User Retention** (does this make the custom leaderboard stickier?) and **Sustainability** (can it be built cleanly in under 1 hour of agent work?).
3. Pick **exactly ONE** high-impact task for today.
    - *Initial Priority #1 (if not yet done):* Implement IP-based geo-detection (use Cloudflare's free `CF-IPCountry` request header!) so the **"India Favorites"** filter defaults to ON for Indian IPs and OFF for non-Indian IPs.
    - *Initial Priority #2 (if not yet done):* Add a lightweight, zero-friction feedback widget on the site so users don't have to DM manually.

## Step 2: Build & Verify
1. Ensure you are on the `develop` branch (`git checkout develop; git pull origin develop` in PowerShell).
2. Implement the change with minimal file churn. Run existing tests/build checks (`npm run build` in `frontend/`, `mvnw.cmd compile -DskipTests` in `backend/`) to confirm nothing breaks.
3. Commit with a clear message and push to `origin develop`.

## Step 3: Log
- Mark the item as `[SHIPPED to develop]` in `entrepreneur/feedback_log.md` and record the commit hash and summary for the daily email.