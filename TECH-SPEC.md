# ekitty — Technical Spec

Architecture, tech stack, and the reasoning behind the non-obvious decisions. For the friendly overview, read [README.md](README.md).

---

## 1. What it is

ekitty is a single-page client-side application that visualises an equity portfolio as an animated "field" of SVG cat glyphs. There is no backend database or auth; Express serves static files plus the optional `POST /api/mr-bungles` endpoint. Portfolio calculations, CSV parsing, layout, costume state, and digest construction remain client-side.

Repo layout:

```
client/
  index.html              # Vite entry; fonts, analytics snippet
  public/data/            # canonical portfolio.csv (served at /data/)
  src/
    pages/Home.tsx        # portfolio state, search, controls, and interactions
    components/           # PortfolioField, CatGlyph, FieldControls, Drawer, Header, Legend
    lib/
      portfolio.ts        # CSV parsing + all financial calculations (pure)
      portfolioVisuals.ts # visual encoding: size/pigment/emphasis per lens (pure)
      portfolioOpening.ts # factual headline + guided-question counts (pure)
      portfolioMeta.ts    # validated demo price-date metadata (pure)
      kittyExpressions.ts # return-based face derivation (pure)
      exportPortfolioPicture.ts # Canvas 2D PNG rendering (browser-only)
      packField.ts        # deterministic Holdings/Timeline packing (pure)
      kittyLabels.ts      # canvas-measured cat labels (browser-only)
      uiState.ts          # UI state helpers (pure)
      *.test.ts           # vitest unit tests for the pure modules
    hooks/                # usePackedField/usePackedTimeline, usePersistFn, useComposition, useMobile
    contexts/ThemeContext # light/dark mode
shared/const.ts           # constants shared between client and server
shared/mrBungles.ts       # Mr. Bungles digest schema + grounded directive builders (client and server)
server/index.ts           # production static file server (Express) + /api/mr-bungles mount
server/mrBungles.ts       # validated, rate-limited, cached router for /api/mr-bungles
server/mrBunglesService.ts # runtime-neutral cache, in-flight dedupe, rate limits, and grounding
server/mrBunglesProvider.ts # OpenAI-compatible provider call (local config + server defaults)
server/mr-bungles-prompt.ts # Mr. Bungles system/wire contract
functions/api/mr-bungles.ts # Cloudflare Pages adapter for the same relay service
scripts/                  # one-off data verification scripts (.mts)
pnpm-workspace.yaml       # pnpm 12 patches, overrides, build allowances, and release-age exclusions
vite.config.ts            # build config + three custom dev plugins
```

## 2. Stack

| Layer             | Choice                                                                              | Version |
| ----------------- | ----------------------------------------------------------------------------------- | ------- |
| Language          | TypeScript (strict, `tsc --noEmit` gate)                                            | 5.6     |
| UI framework      | React                                                                               | 19.2    |
| Build tool        | Vite                                                                                | 7.3.8   |
| Styling           | Tailwind CSS v4 (`@tailwindcss/vite`, CSS-first config)                             | 4.1     |
| Component library | shadcn/ui-style Radix primitives in `components/ui/`                                | —       |
| Animation         | CSS transitions + GSAP field choreography + Framer Motion overlays                  | 3.15    |
| Charts            | None in the shipped path (recharts present only for a `ui/chart.tsx` shim)          | —       |
| Server (prod)     | Express static file server, bundled with esbuild                                    | 4.21    |
| Router            | wouter (patched — see §6)                                                           | 3.7     |
| Forms/validation  | react-hook-form + zod v4                                                            | —       |
| Tests             | Vitest                                                                              | 4.1     |
| Package manager   | pnpm 12 (`packageManager` pins the version; settings live in `pnpm-workspace.yaml`) | 12.5.1  |
| License           | Dual: non-commercial free / commercial paid — see [LICENSE.md](LICENSE.md)          | —       |

### Deliberate absences

- **No state-management library.** The app is one screen; `useState`/`useMemo` in `Home.tsx` plus a theme context cover it. Redux/Zustand would be architecture tourism.
- **No charting library.** The transaction timeline is drawn as positioned DOM nodes inside the shared native scroller, not as a chart. A chart lib would fight the ink-field metaphor.
- **No backend portfolio logic.** The sole exception is `POST /api/mr-bungles`: a bounded, validated, cached forwarder to an env-configured model provider; portfolio calculations stay client-side.

## 3. Data model and pipeline

**Source of truth:** a CSV with columns `company, buy_qty, avg_price, current_price, prev_close_price, txn_date`. `prev_close_price` remains optional for imported files, but the canonical file populates it for every lot. One row = one purchase lot. The canonical file lives at `client/public/data/portfolio.csv` and is fetched from `/data/portfolio.csv`.

Pipeline:

1. **Parse** — `parsePortfolioCsv()` in `lib/portfolio.ts`. Hand-rolled line/cell parser (handles quoted cells, `\r\n`, currency symbols via a `[^0-9.-]` scrub). No CSV dependency; parsing is pure and unit-tested.
2. **Aggregate** — lots roll up into company-level `PortfolioPoint`s: invested value, current value, absolute and percentage P&L, lot age, tax sensitivity, ETF flag.
3. **Derive visuals** — `portfolioVisuals.ts` maps each point to size / pigment / emphasis under the active _visual lens_:
   - `portfolio-impact` — size from position value, colour from P&L sign and magnitude
   - `trade-quality` — size from P&L magnitude, colour from entry quality
   - `capital-at-risk` — alternative risk-weighted encoding
   - Normalisation uses linear or √ scaling with clamped percentiles so one whale holding doesn't flatten the entire palette.
4. **Opening** — `portfolioOpening.ts` derives the headline and guided-question counts from the active view's points. Deep losses are at least 25% below cost; Bangers exceed 30% return; movers require a verified previous close and an absolute move of at least 5% in one trading day; tax review uses the active market profile.
5. **Expression** — `kittyExpressions.ts` derives content above +1%, neutral within ±1%, and worried below −1%; zero-cost or invalid returns stay neutral.
6. **Layout** — deterministic overlap-free packing for Holdings and Transactions (`packField.ts`). Both views share measured labels, native scrolling, selection, search, reset, and See all.
7. **Animate** — see §4.

The portfolio summary header is retractable: the wordmark, provenance, CSV action, and expand/collapse control remain available while the headline, totals, view switch, freshness, and questions are hidden.

### Data honesty rules

These are enforced in code, not convention:

- **Day-change is never imputed.** `prev_close_price` is optional per lot. Day-mover values are computed only when _every_ contributing lot has a valid positive previous close; partial coverage renders as "unavailable", never zero.
- **Current-value-by-date ≠ historical value.** The (prototype-stage) cumulative series idea is explicitly gated in `docs/timeline-storytelling-spike.md`: with only today's marks, a dated value series answers "what would accumulated lots be worth today", not "what was the portfolio worth then". The doc requires explicit labelling and a ship/reject review gate.
- Uploaded CSVs are stored in `localStorage` under `ekitty-portfolio-csv`, with the saved import timestamp under `ekitty-portfolio-imported-at-v1`. The header labels them “Your portfolio”, shows the import date, and states that the price date was not supplied.
- The demo CSV and `portfolio-meta.json` are fetched with `cache: "no-cache"`. `pricesAsOf` is validated as a real ISO calendar date and displayed independently of the computer clock. Missing or invalid metadata renders “Price date not supplied”; `Last-Modified` is never presented as the price date.
- Tax flags are the existing loss-plus-330-day age heuristic, not verified tax eligibility. Holding age means oldest known lot; no missing dates, prior closes, history, volatility, or quote freshness are invented.

## 4. Rendering and animation

**Holdings layout** — `packField()` sorts by the active lens weight, scales cat area proportionally with a legible minimum, and places each reserved cat-plus-label box on a deterministic outward search. The app and tests share `getHoldingsFieldOptions()`. Labels are measured with canvas after `document.fonts.ready`; portfolios above 120 items run in a Web Worker and the previous layout stays visible until the replacement arrives.

**Holdings scrolling** — one fixed native `overflow:auto` region provides touch, trackpad, scrollbar, and keyboard scrolling. Mouse drag-to-pan is additive and suppresses clicks after a 6px threshold. Reset, See all, search, and Mr. Bungles targeting all scroll this same container. GSAP animates the world transform for See all; reduced motion applies the final state instantly.

**Transactions layout** — `packTimeline()` creates one column per literal month from the first dated purchase through the last. Busy months widen; empty months remain narrow tracks. Gains stack above a shared zero line and losses below it, ordered by absolute money P&L. Undated purchases append to a distinct `No date` column. The app and tests share `getTimelineFieldOptions()`.

**Transactions navigation** — the same native two-axis scroller used by Holdings carries the timeline. Reset opens the latest purchase month with the zero line in view. Month labels sit on the line and duplicate into a pinned row below the header whenever the line leaves the viewport; the active month is announced after scrolling settles. Same-company focus fades other companies without moving cats, and Previous/Next purchases move focus to off-screen matches.

**Field choreography** — `useFieldChoreography.ts` uses GSAP only for compositor-friendly `opacity`/`transform` work: a staggered opening reveal of visible cats ordered largest first, a left-to-right zero-line draw, month-label entrance, See all zoom, pinned-month row slide, same-company fade stagger, and a subtle selected-focus ring bloom. Native scrolling remains the only user-driven pan/zoom mechanism. Freeze and reduced motion skip movement and apply final states immediately; no animation changes layout or financial data.

**First-session entrance** — the opening reveal plays once per tab session, largest first, with a 12px rise and opacity over at most 900ms. `sessionStorage` suppresses repeat visits; reduced motion and Freeze apply the final state without movement. The factual headline renders immediately and is never animated.

**Guided questions** — selecting a question saves the current See all state, fits the field, and fades non-matches to 20% without removing or moving them. Selecting the same question again restores the prior See all state and scroll position. Questions with no matches, no verified day-change coverage, or no market tax rule are omitted.

**Filter feedback and costumes** — the header always shows a persistent status line. When filters are active it names the active question and costume labels and reports the combined matching count. Costume options include every costume available in the active view, render as icon-and-name toggle buttons, and disable costumes not present in the current portfolio. They support multiple simultaneous selections. Question and costume filters combine with AND; selections within the costume group combine with OR.

**Readable See all** — Holdings keeps a 45px minimum packed target, so its overview remains scrollable when that minimum makes the field larger than the viewport. Transactions uses the pure viewport fit, compressing the whole timeline into the viewport even when targets become smaller. Toggling See all off zooms back in and centres the scrollable field rather than restoring the previous scroll position.

**Details placement** — desktop placement tests right, left, above, and below candidates against the selected cat-plus-label box and header, then uses the first clear fit. The close action is pinned to the panel's top-right and an outside pointer press dismisses the panel; clicking the selected cat again also closes it. Widths below 768px use a native modal `<dialog>` in the top layer, with focus trapping, inert background, Escape and backdrop dismissal, and a scrollable body above the persistent controls. The sheet may cover the header and sizes itself from the viewport minus the controls. Same-company purchase navigation renders inside the modal on phones. Metric values stay on one line.

**Overview preview** — on desktop in Transactions See all, hovering or focusing a cat opens the same details section beside the compressed cat without changing selection or moving focus. A short hide delay keeps the panel open while the pointer or focus crosses from cat to panel; Escape, outside press, or the close action dismisses it. Clicking a cat still exits See all and zooms to that purchase.

**Lot totals and medallions** — every lot row shows `buy_qty × avg_price` plus the computed purchase total. The gold tax medallion is centred on the cat's circular holder rather than offset to the chest.

**Expressions and reaction** — `PortfolioKittySvg` changes only the eyes and mouth for content, neutral, and worried states. `CatGlyph` triggers one 220ms blink/paw-dip reaction on hover, focus, or tap, guarded by Freeze and reduced motion. The accessible cat name includes the expression label.

**Viewport-only bob** — a shared `IntersectionObserver` watches the real cat buttons with a zero threshold. Only intersecting cats receive the 0–2px bob animation. `visibilitychange` removes the animation while the tab is hidden; Freeze and reduced motion apply the same static final state.

**Picture export** — `exportPortfolioPicture.ts` uses standard Canvas 2D and serialized SVG images, not the volatility-gated `canvas-html` API. It exports either the current field viewport or the whole packed field, caps output at 4096px, and draws no text by default. Optional labels include company names and return percentages only; amounts are never drawn.

**Accessibility constraints baked into motion:**

- `prefers-reduced-motion` freezes bobbing (`effectiveFrozen`) while keeping every interaction functional.
- Every cat is a real `<button>` whose accessible name combines its visible company/return label with an `sr-only` description (profit/loss, amount, percent, active lens, day move, ETF/tax status). Transaction descriptions also include purchase date, quantity, average buy, invested value, and current value.
- Cat accessible names include the derived expression; the legend provides text equivalents for all three faces.
- The shared scroll region is focusable, named, and padded so focused cats clear the fixed header and control bar. Search exposes one debounced polite status and Enter cycles matches without moving focus.
- Controls meet a 44px minimum hit area; primary field controls are 56px high. Hover affordances have focus equivalents.
- A skip link bypasses the cat list. Phone headers disclose secondary review content, Guide uses a bottom sheet, and view changes announce the resulting headline.
- Mr. Bungles provider controls live inline in **Settings → Mr. Bungles (AI)**. The form stores provider URL, model, and API key only in browser local storage and validates fields independently. Clicking the perch sends the digest directly with the saved configuration.
- Persistent field, drawer, legend, and detail text is at least 12px. Privacy and credit links live in Guide and Settings rather than a low-contrast fixed footer.

### Costume semantics

Each kitty may wear one main costume (plus an ETF basket). `deriveCostumeStates()` in `client/src/lib/portfolioCostumes.ts` computes the eligible states per record; `COSTUME_ORDER` decides priority, the first non-`basket` eligible state is drawn, and any remaining eligible states are not drawn. Share denominators use the instrument-filtered portfolio _before_ search or guided-question filters; a share is unavailable when denominator inputs are negative or non-finite. The costume palette uses brass `#9b5939`/`#d79b79` — never Catkin Gold — and adds no animation beyond the base bob; costumes freeze under reduced motion and the Freeze control.

| Costume     | Field view                                                        | Transactions view                                                  |
| ----------- | ----------------------------------------------------------------- | ------------------------------------------------------------------ |
| Wounded     | Bandage · blended loss of at least 25%.                           | Bandage · this purchase has lost at least 25%.                     |
| Monopoly    | Top hat + green coat · at least 20% of portfolio current value.   | —                                                                  |
| Firefighter | —                                                                 | Fire jacket · this purchase used at least 10% of invested capital. |
| Parachute   | Parachute · holding down at least 2% today; every lot covered.    | Parachute · purchase down at least 2% today; prior close known.    |
| Rocket      | Rocket pack · holding up at least 2% today; every lot covered.    | Rocket pack · purchase up at least 2% today; prior close known.    |
| Strutting   | Brass chain + shades · blended gain of at least 50%.              | Brass chain + shades · this purchase has gained at least 50%.      |
| Patchwork   | Split coat · winning and losing purchases within one holding.     | —                                                                  |
| Fledgling   | Eggshell cap · every purchase is dated and under 30 days old.     | Eggshell cap · this purchase is under 30 days old.                 |
| Veteran     | Reading glasses · oldest known purchase is at least 730 days old. | Reading glasses · this purchase is at least 730 days old.          |
| Tightrope   | Balance pole · blended return is within 1% of break-even.         | Balance pole · this purchase is within 1% of break-even.           |
| Fog         | Dotted veil · day-change unavailable for the complete holding.    | Dotted veil · day-change unavailable for this purchase.            |
| Basket      | Woven basket · all contributing lots are classified as ETF.       | Woven basket · this purchase is classified as ETF.                 |

## 5. Design system decisions

The design language ("Inkfield Menagerie", documented in `ideas.md`) drives several technical choices:

- **White canvas sovereignty.** The field remains primary; the factual header stays compact, four labelled controls persist in a solid adaptive bar, and accounting stays behind Settings. Overlays are temporary and subordinate to the cats.
- **Typography:** DM Mono for everything numeric/control, Fraunces reserved for the drawer title and focus label (editorial contrast), loaded via Google Fonts with `display=swap`.
- **Catkin Gold `#D8AE37` is semantically reserved** for tax-loss collars and key emphasis, and is the dark-theme focus colour — never decoration. The light-theme focus token uses high-contrast charcoal so the ring remains visible on white.
- **Colour direction:** gains use alpine-to-emerald greens, losses clay-to-rose reds (`#17885b`/`#ff3b3b`, dark-mode variants `#4ade80`/`#ff6b6b`). Dark mode is a full token set in `index.css` toggled through `ThemeContext`, not a filter.
- **Glyphs are information marks**, not mascot art: `PortfolioKittySvg.tsx` parameterises stroke, fill pigment, collar, lean, whisker energy per record, so variation encodes data.

## 6. Tooling and build decisions

- **pnpm is pinned by `packageManager`** and configured through `pnpm-workspace.yaml`; `pnpm-lock.yaml` records the resolved graph, patch hash, and override for reproducible installs.
- **pnpm 12's supply-chain gate is enforced.** `minimumReleaseAgeExclude` contains exact transient exclusions for `electron-to-chromium@1.5.516` and `https-proxy-agent@5.0.2`, which were published inside pnpm's minimum release-age window after Dependabot merged them. Keep exclusions version-specific and remove them once the packages age out.
- **wouter is patched** (`patches/wouter@3.7.1.patch`). The patch and the `tailwindcss>nanoid` override are declared in `pnpm-workspace.yaml` so they survive lockfile regeneration under pnpm 12. If you bump wouter, re-check the patch applies.
- **esbuild bundles the server separately** from Vite (`server/index.ts → dist/index.js`, `--packages=external`): the server keeps normal Node resolution for express while the client gets Vite's optimised bundle. One `pnpm build` produces both.
- **Client vendors are split by role** (React, motion, camera/GSAP, and validation) so the entry chunk stays below Vite's 500 kB warning threshold and stable libraries can be cached independently.
- **Vite root points at `client/`**, aliases `@` → `client/src`, `@shared` → `shared/`. Output goes to `dist/public`, matching what the Express server serves.
- **Three custom dev-only Vite plugins** live inline in `vite.config.ts`:
  1. **Storage proxy** — serves `/data/*` from local `client/public/data/`, the canonical privacy-preserving source. Missing files return 404.
  2. **jsx-loc plugin** — injects source-location attributes for debugging.
  3. **Mr. Bungles route** — mounts the same `createMrBunglesRouter` used in production at `/api/mr-bungles`, so dev and prod share the endpoint.
- **Analytics is opt-in via env.** `VITE_ANALYTICS_ENDPOINT` / `VITE_ANALYTICS_WEBSITE_ID` (self-hosted Umami) are interpolated into `client/index.html`; copy `.env.example` → `.env` or the script tag resolves empty. No third-party analytics by default.
- **Type-checking is a gate:** `pnpm check` runs `tsc --noEmit`; formatting is Prettier (`.prettierrc`).

### Mr. Bungles

Mr. Bungles is an optional, request-only AI commentary feature: provider setup lives in Settings, and clicking the Glass Kitty returns one grounded directive.

- **Digest construction is client-side and validated twice.** `shared/mrBungles.ts` defines a strict Zod schema for the digest and the reply; the client and endpoint separately enforce a 32 KiB request limit. The digest carries at most 13 targets: the union of the top 3 by concentration, worst losers, best gainers (by absolute P&L), and day movers (by absolute percent), plus one quiet curiosity. Holdings use company totals; transactions use the exact lot. Totals cover the full instrument-filtered portfolio, while targets respect the active search.
- **The model selects, never writes.** The system/wire contract in `server/mr-bungles-prompt.ts` instructs the model to return exactly one of the digest's precomputed, grounded utterances — not a freeform financial forecast. The response is validated verbatim against the digest on the server _and_ again in the client. The persona has no chat channel, signature, or disclaimer; the single app-level disclaimer lives in the portfolio legend.
- **Provider wiring:** the server provider (`server/mrBunglesProvider.ts`) calls an OpenAI-compatible Chat Completions endpoint. Browser setup is validated by `shared/mrBungles.ts`, persisted by `client/src/lib/mrBunglesSettings.ts` in local storage, and sent per request with its own API key. Request-supplied endpoints must be public HTTPS addresses; the relay validates all DNS answers before connecting. The Express router and Cloudflare Pages Function share `server/mrBunglesService.ts` for caching, in-flight deduplication, rate limits, and grounding. The Pages adapter uses DNS-over-HTTPS validation followed by the Workers `fetch` transport, so static-only Pages deployments still enforce the relay boundary without unsupported raw TLS socket APIs. Trusted server-environment endpoints retain localhost support. `LLM_PROVIDER=morph` (the default) reads `MORPH_API_KEY` / `MORPH_MODEL` (default `morph-kimik3`) / `MORPH_BASE_URL` (default `https://api.morphllm.com/v1`); any other `LLM_PROVIDER` falls back to the generic `MR_BUNGLES_BASE_URL` / `MR_BUNGLES_MODEL` / `MR_BUNGLES_API_KEY` path, which defaults to OpenAI. Server defaults are read from `.env` through `process.loadEnvFile`, used only without browser setup, and never enter the client bundle. Deployment egress rules are defense in depth, not a replacement for address validation.
- **Operation bounds:** server reply cache 64 entries / 60 s, client cache 8 entries / 60 s (memory only); identical in-flight requests deduplicate, at most 4 concurrent distinct calls, and at most 30 new provider calls per rolling minute per process. The provider deadline is 40 s, the client deadline is 45 s, and the provider body is capped at 64 KiB. Failure map: malformed JSON/schema → 400, oversized body → 413, wrong content type → 415, non-POST → 405, foreign origin → 403, schema-valid digest without actionable targets → 422, busy or rate-limited → 429, unconfigured → 503, ungrounded or upstream failure → 502.
- This is **not** distributed rate control or auth; public deployments that need additional abuse resistance should add edge controls rather than new infrastructure here. Static-only hosting without the Pages Function or `pnpm preview` cannot supply the endpoint — the field still works and Mr. Bungles reports himself unavailable.

## 7. Testing

Unit tests target the **pure layers** — `lib/portfolio.test.ts`, `portfolioAcceptance.test.ts`, `portfolioVisuals.test.ts`, `portfolioOpening.test.ts`, `portfolioMeta.test.ts`, `portfolioLoader.test.ts`, `kittyExpressions.test.ts`, `packField.test.ts`, `timelineMonth.test.ts`, `portfolioOverlays.test.ts`, `uiState.test.ts`, `mrBunglesEndpoint.test.ts`, `mrBunglesPages.test.ts`, `mrBunglesTransport.test.ts`, and `mrBunglesSettings.test.ts` — covering CSV edge cases, aggregation correctness, percentile/normalisation behaviour, factual headline/question counts, metadata validation and no-cache loading, expression thresholds, deterministic Holdings/Timeline packing, area proportionality, real-data no-overlap checks, undated placement, long histories, timezone-safe month derivation, UI-state helpers, and both relay adapters. Because the Vite root is `client/`, all tests — including the server HTTP endpoint and Pages Function tests — live under `client/src`. Run with `pnpm test` or `pnpm exec vitest` (Vitest 4).

SSR component tests cover glyph paths, expressions, costume layers, accessible labels, and legend scope. Browser checks validate perceptual rendering and interaction at desktop/mobile sizes, in both themes, with keyboard and reduced motion, plus visibility-aware bobbing and text-free/labeled PNG export. Additional data acceptance scripts include:

- `scripts/verify-august-placement.mts` — reports specific companies' transaction month indices against the true first/last dated months, with no 24/48-month cap.
- `scripts/verify-refresh.mts` — parses the current canonical CSV and summarises rows/dated rows/ETF classification/year-badge eligibility against expectations after each data refresh.

(`verify-refresh.mts` still contains a hardcoded path from its original authoring environment; update it before reuse.)

This split is deliberate: financial math and both packing modes are exact and regression-tested; perceptual rendering and interaction are also verified in Chromium at desktop/mobile breakpoints.

## 8. Known constraints and sharp edges

- **Market profiles.** `shared/marketProfiles.ts` is the single source of currency code/symbol, digit grouping, date style, and the age-based loss-review threshold per market (India default; US, Singapore, UK companions — SG/UK set `taxReviewAgeDays: null` rather than inventing a threshold). The drawer switch re-dresses the field live; the digest carries `market` so Mr. Bungles speaks the same units, and the schema validates `taxFlag` against the profile's threshold.
- **Single-page scope.** wouter routes exist for `/`, `/privacy`, and a 404 fallback; there is no deep-linkable state (drawer open, selected cat, zoom). State is intentionally ephemeral except the imported CSV.
- **localStorage as the only persistence.** Clearing site data loses an uploaded portfolio and saved Mr. Bungles provider setup, including the local API key. The canonical `portfolio.csv` in-repo is the durable portfolio record.
- **Prices are manual.** `current_price` comes from whatever produced the CSV. Nothing fetches live quotes — a privacy choice, not an oversight. The demo date comes only from committed metadata; imports do not claim a price date.
- **Daily-move text uses verified prior-close data.** The canonical `client/public/data/portfolio.csv` was refreshed from Yahoo Finance NSE chart data on 30 December 2026 and every lot has a positive `prev_close_price`. A violet line appears only for moves of at least 2%; missing coverage suppresses it for the affected holding. Never synthesize it.
- **Transactions has no month cap or zoom window.** Every month between the first and last dated purchase renders, empty months included. Native scrolling replaces the old camera, month zoom, and older/newer buttons.
- **Dev scripts assume Linux paths** (`scripts/*.mts`); they're migration artifacts from the original build environment, not part of the runtime.
- **Map iterators need `Array.from`.** The TS target predates downlevel iteration; spread/`for…of` over `Map` iterators fails typecheck — collect with `Array.from(...)` instead.
- **Do not exclude tests from `tsconfig.json`.** An excluded test opens in an IDE inferred project without `paths`, so imports such as `@shared/*` degrade to `any` and callbacks report `noImplicitAny`; keeping tests included makes editor diagnostics match `pnpm check`.
- **Tailwind v4 `focus-visible:outline` never sets `outline-style`.** Use `focus-visible:outline-solid` for focus rings on non-`button`/`select`/`input` elements. The global rule in `index.css` covers buttons, selects, inputs, and the shared scroll region.
- **Standalone SVG mounts need explicit size.** `PortfolioKittySvg` carries no width/height attributes; browser-default 300×150 overflows small wrappers — set `width:100%;height:100%` (or fixed dims) on the host.
- **Picture export is local and text-free by default.** Canvas rendering uses serialized SVG images and never draws amounts. Company names and return percentages appear only after explicit opt-in.
- **Guard stale async `finally` blocks by controller.** When a new request can start before an old one settles, compare `pendingAbort.current !== controller` inside `finally` so an old request can't clear the new one's busy state or timeout.

## 9. Extension points

If you're picking this up:

- **New visual lens:** add a variant to `VisualLens` in `portfolioVisuals.ts`, implement its size/color raw-score functions, register it in the drawer's lens selector, extend legend content in `PortfolioLegend.tsx`.
- **New CSV column:** extend `PortfolioLot` and the parser, then decide whether it feeds calculation (`portfolio.ts`), visuals (`portfolioVisuals.ts`), or both. Add acceptance coverage mirroring `portfolioAcceptance.test.ts`.
- **Live prices:** would require either a tiny proxy endpoint in `server/index.ts` or a user-supplied quote CSV merge in `parsePortfolioCsv`'s output shape. The day-change model in `docs/timeline-storytelling-spike.md` already defines how partial coverage must degrade.
