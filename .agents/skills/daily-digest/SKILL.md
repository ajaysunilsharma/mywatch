---
name: daily-digest
description: Summarizes all outreach sent, feedback triaged, code deployed to develop, and next-day priorities, then emails the founder. Use at the end of every daily entrepreneur loop.
---

# Daily Founder Digest

## Step 1: Compile & Save Summary
Write a concise report to `entrepreneur/last_digest.md` covering:
1. **Outreach Sent / Drafted:** Links to Reddit/IG threads + drafted comments + list of creators/brands emailed or drafted (and their region: India/Global).
2. **Product & Code (`develop`):** What feedback was selected, what was coded, commit hash, and deploy status.
3. **Revenue & Strategy Note:** One behavioral or monetization insight moving us closer to the first $1,000.
4. **Founder Action Needed (if any):** Anything awaiting sign-off, CAPTCHA, or login.

## Step 2: Update State & Send Email
1. Update `entrepreneur/state.md` with today's date and metrics.
2. Run `py .agents/skills/daily-digest/scripts/send_email.py --subject "Daily Startup Loop - [DATE]" --body-file entrepreneur/last_digest.md` to send the email. *(On Windows, use `py` instead of `python` to avoid the Microsoft Store stub.)*