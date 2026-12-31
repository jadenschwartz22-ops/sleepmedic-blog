# SleepMedic Operations

The single runbook. North star and strategy: `docs/2026-08-22-north-star-free-value-engine.md`.

## Runs automatically

| What | Where | When |
|---|---|---|
| Site deploy | GitHub Pages | every push to `main` |
| RSS poll -> new-post newsletter | Pi | every 30 min |
| Subscriber-list backup email | Pi -> `ADMIN_EMAIL` | daily |
| Discord notifications (subs, plan leads, new posts, briefs) | Pi | on event |

**Posts are not published automatically.** `weekly-blog-draft-auto.yml` has been disabled since 2026-10-18.
Do not re-enable its Gemini pipeline (`scripts/generate-blog-post.mjs`): it invented paper IDs, and on
2026-12-03 45 of its posts were replaced by "sources being checked" notices (b3cd6af; originals in git history).
Restore one only after checking every ID and claim against the source.

## Signups

`/subscribe` only emails a confirm link; `GET /confirm` shows a button and only its POST subscribes. The plan quiz
sends the plan with the same link. A request must name a source in `SOURCES` (`pi-service/server.mjs`), so add
a new form's source there. Limits: 3 per IP per hour, 40 mails a day. Unconfirmed entries expire after 7 days
(`pi-service/pending-subscribers.json`). The RSS watcher never mails a post older than 3 days.
Test: `node pi-service/test-subscribe.mjs`.

## Weekly human rhythm

1. **Weekly brief** — draft it, propose it, tap approve in Discord (see below).
2. **Every ~2 weeks** — one pillar guide (`/guides/`, `/schedules/`).
3. **Ongoing** — log practitioner tips into `docs/field-tips.md` as Jaden hands them over.

## Deploy

**Site** (any HTML, script, or doc change):
```bash
git push origin main          # GitHub Pages picks it up
```

**Pi service** (anything under `pi-service/`):
```bash
ssh pi-ts 'sudo -u sleepmedic git -C /srv/sleepmedic-blog pull --ff-only && sudo systemctl restart sleepmedic'
```

## The weekly brief

Never send blind — Discord's link crawler fetches URLs, so the service **never sends on GET**.

```bash
curl -X POST "https://pi.sleepmedic.co/brief-propose?key=$ADMIN_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"subject":"...","html":"<p>...</p>"}'
```

Drops an approval card in Discord -> tap the link -> confirm page with a **Send it** / **Reject**
button (POST only). Drafts live in `docs/briefs/`.

Direct send, no approval: `POST /send-brief?key=$ADMIN_KEY` with the same body.
Test a brief: add `&test=1` — delivers ONLY to ADMIN_EMAIL with a [TEST] subject prefix, never the list.

## Where things live

| Path | What |
|---|---|
| `index.html`, `blog/`, `manual/`, `plan/`, `schedule/`, `schedules/`, `tools/`, `guides/`, `about/`, `privacy/` | the site |
| `pi-service/server.mjs` | subscribe, plan-lead, unsubscribe, briefs, RSS poll, backups, Discord |
| `scripts/generate-blog-post.mjs` | the old Gemini pipeline (disabled) |
| `scripts/editorial/topics.yaml` | topic buckets (shift-worker only) |
| `VOICE.md` + `scripts/editorial/style_guidelines.md` | how it's written |
| `scripts/generate-sitemap.mjs` | sitemap — **static page list is inside the script** |
| `scripts/covers/make-cover.mjs` | deterministic SVG cover art; slug picks a **motif** (settle, split, menu, guard, horizon, descend, orbit) so covers differ at card size |
| `scripts/covers/render-cover.mjs` | renders a cover to `blog/posts/images/<slug>-cover.jpg` at 1200x630 (qlmanage + sips). Pass `--motif=<name>` to choose deliberately |
| `scripts/research/` | transcript fetcher; output lands in `research/` (**gitignored, never commit or republish**) |
| `docs/briefs/`, `docs/field-tips.md` | brief drafts, tip inventory |

## SEO

- **New page? Add it to `STATIC_PAGES` in `scripts/generate-sitemap.mjs`** — it does not autodiscover.
  Then `node scripts/generate-sitemap.mjs`.
- Google Search Console: domain property, verified by Cloudflare DNS TXT.
- IndexNow key file: `c19c753ee9ad44ea99bf10b202e9f242.txt` at repo root. After a big content push,
  ping it with **curl** (this Mac's system Python has no CA bundle — urllib will fail).
- `llms.txt` at root for LLM crawlers.

## Emergency

```bash
curl https://pi.sleepmedic.co/health                      # {"status":"ok","subscribers":N}
ssh pi-ts 'sudo systemctl restart sleepmedic'  # service wedged
ssh pi-ts 'sudo journalctl -u sleepmedic -n 50' # why
sudo systemctl restart cloudflared                        # pi.sleepmedic.co unreachable
```

**Lost subscribers?** The daily backup email to `ADMIN_EMAIL` is the off-device copy — search the
inbox for `[backup] SleepMedic subscribers`. `pi-service/subscribers.json` is gitignored and exists
only on the Pi.

## Config

Pi `.env` (mode 600, never committed): `RESEND_API_KEY`, `FROM_EMAIL`, `ADMIN_KEY`, `ADMIN_EMAIL`,
`DISCORD_WEBHOOK_URL`, `PORT=3847` (listens on 127.0.0.1 only; cloudflared is the one way in).
GitHub repo secret: `GEMINI_API_KEY`.
Analytics: GA4 `G-717M9L2RTM` (see ANALYTICS.md).
