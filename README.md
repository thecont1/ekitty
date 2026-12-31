# ekitty 🐈

**Your stock portfolio, drawn as a field of living ink cats.**

ekitty takes a simple spreadsheet of your share purchases and turns it into a calm, playful picture: every holding becomes a hand-drawn cat on a white field. Bigger position → bigger cat. Profit → green cat. Loss → red cat. Old enough to be tax-loss harvesting material → a little gold medal.

No dashboards, no tickers, no logins. Just cats that mean something.

---

## What you'll see

- **A factual opening** — the headline counts the current view and its gainers, with invested amount and total unrealized gain or loss underneath. The header says whether this is the demo or your imported portfolio.
- **A field of kitties** — each company you own is one cat with a fixed, overlap-free spot. The largest holding opens in the centre; scroll in any direction to meet the rest. A one-time, sub-900ms entrance plays on the first visit in a tab session; reduced motion skips it.
- **Colour tells you profit or loss** — soft green for gains, red for losses, with the intensity matching how big the gain or loss is.
- **Size tells you money** — the bigger the cat, the more you have invested in it (or switch what "size" means using the visual lenses).
- **Every cat is labelled** with its company and return. A violet line shows a verified move of at least 2% since the previous session's close.
- **Faces follow returns** — content above +1%, neutral within 1% of break-even, and worried below −1%. Hover, focus, or tap for one blink and paw dip; only visible cats bob, by no more than 2px.
- **Gold collars** mark lots old enough to care about for tax-loss harvesting.
- **Twelve costumes** add one true story per kitty: a bandage for a deep loss, brass shades-and-chain for a runaway gain, a top hat for a concentrated holding. One main costume wins; an ETF basket may join it. Switch costumes off in the drawer; gold tax collars stay independent.
- **Click a cat** for exact figures. Its details open beside it without covering the cat on desktop or in a bottom sheet on phones; selecting it never moves the field.

## Two ways to look at your portfolio

1. **Holdings view** — the default overlap-free field of all your holdings. Switch views from the header.
2. **Transactions view** — every purchase becomes its own kitty in its true month. Gains stack above a shared line, losses below it, and busy months grow wider. Scroll in any direction through the full history; purchases without a date sit in a final `No date` column. Click a purchase to focus its company, then use Previous/Next to reach its other purchases.

## Mr. Bungles

Mr. Bungles, the Glass Kitty, points rather than chats. Open **Settings → Mr. Bungles (AI)** to choose an OpenAI-compatible base URL and model, and enter your API key. Setup is saved only in this browser's local storage; **Clear setup** removes it. Clicking Mr. Bungles sends one blunt, digest-grounded request, and **Show me** focuses the exact holding or purchase. He follows the active view, instrument mode, and search, speaks only supplied facts, and never accepts replies. The raw CSV is never sent, and cached replies last one minute.

## Bring your own data

ekitty reads a plain CSV file — the kind you can export from your broker or make in any spreadsheet app. Four required columns — `company`, `buy_qty`, `avg_price`, and `current_price` — plus optional `txn_date` and `prev_close_price` (used for the violet daily-move line):

```
company,buy_qty,avg_price,current_price,prev_close_price,txn_date
Zen Technologies,7,1482.10,1775.30,1826.90,2025-09-10
Yes Bank,150,24.03,20.82,21.21,2026-06-16
```

Two ways to load it:

- **Drop it on the page** — drag your `portfolio.csv` anywhere onto the screen (or click the upload spot).
- Or just replace `client/public/data/portfolio.csv` before building, and it loads automatically.

When replacing `portfolio.csv`, also update or remove `client/public/data/portfolio-meta.json`. Its `pricesAsOf` date must describe the replacement CSV; otherwise the header will show a stale price date.

Your CSV stays in your browser. There is no account, server database, or sync. The app remembers imports and Mr. Bungles provider setup locally; only an explicit click on Mr. Bungles sends the limited digest described above.

## Price freshness

The demo CSV is fetched with `cache: "no-cache"` and paired with `client/public/data/portfolio-meta.json`. The header shows the committed `pricesAsOf` date, not the browser's current date. Imported files show the saved import date and explicitly say that the price date was not supplied. If metadata is missing or invalid, the header says “Price date not supplied”.

## Things you can tweak

The four labelled controls sit in a compact bar at the top right on desktop and across the bottom on phones:

- **Settings** opens the drawer, where you can:
  - Show both instruments, only ETFs, or only shares
  - Turn costumes on/off (on by default)
  - Toggle Freeze (stops bobbing)
  - Change what drives each cat's size and colour (the "lenses")
  - Import a different CSV anytime
  - Save the current view or whole field as a PNG

**See all** keeps Holdings targets readable and compresses the whole Transactions timeline into the viewport; toggling back zooms in and recentres the field. **Dark / Light** changes theme. **Guide** opens the legend beneath the control bar on desktop.
There's also a Find field, mouse drag-to-pan, and full keyboard access. Every cat is reachable with Tab and announces its numbers to screen readers. Openings and focus changes have a restrained ink-like choreography; if your system asks for reduced motion, the cats politely hold still.

The header also offers four data-backed questions when they have matches: **Deep losses** (25% or more below cost), **Bangers** (return above 30%), **±5% today** (verified previous-close move of at least 5% in one trading day), and **Tax review** (the active market's aged-loss flag). On phones, **Review** opens these questions and the opening guidance without crowding the field. Selecting a question fits the whole field and fades non-matches; selecting it again restores the prior scroll position.

A persistent line under the filters names the active question and costume filters and reports how many kitties match. **Costume filters** show every costume available in the current view; costumes not present in the portfolio are disabled. Toggle several at once to keep any of those costumes highlighted. On desktop in Transactions **See all**, hovering or keyboard-focusing a kitty opens its details preview without leaving the overview.

Each lot in the details panel shows its purchase total alongside quantity, average buy, date, and P&amp;L.

Use the chevron in the **ekitty purrrtfolio** box to collapse or expand the summary and enjoy an unobstructed field.

**Guide** opens as a bottom sheet on phones. Keyboard users can use the **Skip past kitty field** link to bypass the long cat list.

**Save picture** lives in Settings. Company names, amounts, and percentages are hidden by default; amounts are never included. You can opt in to company names and returns before exporting the current view or whole field.

## Running it yourself

You need [Node.js](https://nodejs.org) 20.19+ or 22.12+ and [pnpm](https://pnpm.io) 12.5.1 (pinned by `packageManager`).

```bash
pnpm install      # install dependencies
pnpm dev          # open http://localhost:3000
```

To run it as a real website:

```bash
pnpm build        # builds the app and a small web server
pnpm start        # serves it on http://localhost:3000
```

That's it. The app remains a static page, with one optional server endpoint for Mr. Bungles.

Mr. Bungles uses the provider details saved by the user in this browser. Self-hosters may optionally provide server defaults in `.env`: `LLM_PROVIDER=morph` uses `MORPH_API_KEY` / `MORPH_MODEL` (default `morph-kimik3`) / `MORPH_BASE_URL` (default `https://api.morphllm.com/v1`); any other value uses the generic `MR_BUNGLES_API_KEY` / `MR_BUNGLES_MODEL` / `MR_BUNGLES_BASE_URL` OpenAI-compatible path. These server defaults are never `VITE_` variables. Both `pnpm dev` and the built Express server provide `/api/mr-bungles`; a static-only host without the Pages Function or `pnpm preview` cannot supply the AI relay. Use `pnpm start` for a production preview of the AI endpoint.

Cloudflare Pages deployments use [`functions/api/mr-bungles.ts`](functions/api/mr-bungles.ts) with the build output `dist/public`. The Pages Function shares the Express relay's validation, grounding, cache, rate limits, and safe error mapping; [`wrangler.toml`](wrangler.toml) enables the Node compatibility it needs. After changing the function, redeploy the Pages project and confirm `POST /api/mr-bungles` returns JSON rather than an empty 405.

---

## Privacy

Portfolio parsing, calculations, costumes, and storage run locally. Provider URL, model, and API key are stored only in this browser's local storage; there is no central settings repository. Clicking Mr. Bungles sends that configuration plus company labels, selected holding/purchase facts, totals, view/lens and scope flags to the app relay and configured model provider; the raw CSV and lot arrays are not sent. The relay keeps a bounded, in-memory reply cache for one minute and does not log digests or keys. Provider retention is governed by that provider. Font requests and optional self-hosted analytics remain separate — see `.env.example`.

## Credits & license

Built by [Mahesh Shantaram](https://thecontrarian.in).

Free for individuals to use, study, and modify for personal, non-commercial purposes. Businesses that want to offer ekitty commercially need a paid license — see [LICENSE.md](LICENSE.md) or get in touch.

Curious how it works under the hood? See [TECH-SPEC.md](TECH-SPEC.md).
