# ekitty — agent context

Inkfield Menagerie: a local-first portfolio visualizer where every holding or
purchase is an ink-cat mark on a white field. See `TECH-SPEC.md` for
architecture and `README.md` for usage; check/test/build commands are
documented in `TECH-SPEC.md` (run them with `pnpm`).

## Audience and priorities

- Built for non-technical portfolio owners reviewing their own CSV locally.
- Design order: **privacy first, then market neutrality, then playful legible
  ink-cat beauty.** Never invent financial facts; missing data is a missing
  mark, not an estimate.

## Mr. Bungles

- The Glass Kitty is a regal, click-only commentator: it returns one
  precomputed, digest-grounded directive per click. One bounded provider
  retry is allowed after HTTP 429; freeform model text is never accepted.
- Provider controls live in **Settings → Mr. Bungles (AI)**. Provider URL, model,
  and API key persist only in this browser's local storage; `Clear setup`
  removes them. Clicking the perch asks for commentary directly. The relay
  accepts the configuration per request and never logs it. Browser-supplied
  providers require their own key; server env defaults apply only without setup.
- Error surface is an allowlist (`MR_BUNGLES_ERRORS` in `shared/mrBungles.ts`).
  The server never logs or reflects upstream provider bodies; the client maps
  only allowlisted `code` values and falls back to fixed status messages.
- Catkin Gold (`#D8AE37`) is reserved for tax collars, focus rings, and key
  emphasis — never costume art or ornaments.

## Layout invariants

- Holdings and Transactions positions are deterministic and overlap-free
  (`packField.ts`). The field may grow beyond the viewport; one native scroll
  container handles both axes. Labels are part of each cat's reserved box, and
  selection, hover, search, theme, drawer state, and Freeze never change
  positions.
- The four icon actions use one adaptive labelled bar: top right on desktop,
  full width at the bottom on phones. Mr. Bungles sits to the left of the bar
  on desktop and above it on phones. Holdings See all keeps a 45px minimum
  target; Transactions See all compresses the whole timeline into the viewport.
  Toggling back zooms in and recentres the field.
- The header leads with a data-derived Holdings/Transactions headline, invested
  amount and total unrealized P&L, the view switch, and demo/import provenance.
  The summary box can be collapsed to leave the field unobstructed.
  Demo freshness comes only from committed `portfolio-meta.json`; imports show
  their saved import date and never claim a price date. Demo requests use
  `cache: "no-cache"`.
- Guided questions are data-backed and optional: deep losses are at least 25%
  below cost, Bangers are above 30% return, movers require complete verified
  previous-close data and an absolute move of at least 5% in one trading day,
  and tax review follows the active market rule.
  They fit the field and fade non-matches without moving or removing cats;
  selecting the same question restores the prior See all state and scroll.
  A persistent header line names the active question/costume filters and the
  combined match count. Costume filters are multi-select, show every costume
  available in the active view, disable absent ones, and use the same
  fade-without-removing behavior.
- The entrance runs once per tab session, largest first, with opacity and a
  12px rise within 900ms. Reduced motion and Freeze apply final states; the
  factual headline is immediate.
- Transactions uses literal month columns with gains above a shared zero line
  and losses below it. Undated purchases live only in a final `No date` column.
  Clicking a purchase focuses its company without moving any cat; previous/next
  controls reach same-company purchases that are off-screen.
- The pink Mickey pointer replaces the native cursor only while its overlay
  is mounted and active (`data-mouse-cursor`); reduced motion, touch, drawer
  focus, and window blur always restore the native cursor.
- Details anchor to the selected cat-plus-label box on desktop, close on an
  outside pointer press, and keep the close action at the top-right. They use a
  native modal bottom sheet below 768px. The sheet may cover the header and
  sizes itself from the viewport minus the persistent controls; same-company
  purchase navigation lives inside the modal on phones. Mr. Bungles provider
  controls live in Settings; clicking his perch sends the digest. Persistent
  UI text is at least 12px; privacy and credits live in Guide and Settings.
  Lot rows include purchase total. Desktop Transactions See all supports a
  hover/focus details preview that stays open across the cat-to-panel gap and
  closes on Escape or outside press. Tax medallions are centred on the cat holder.
- Phone headers keep the headline, totals, view switch, provenance, Review,
  and Find compact so the field stays usable. Guide is a bottom sheet on phones.
  A skip link bypasses the cat list; cat names combine visible label text with
  an `sr-only` description, and all switch hit areas are at least 44px.
- Expressions are return-based: content above +1%, neutral within ±1%, worried
  below −1%; zero-cost or invalid returns stay neutral. Hover/focus/tap triggers
  one 220ms blink and paw dip. Only visible cats bob, by at most 2px, and hidden
  tabs, Freeze, and reduced motion keep them still.
- Save picture uses local Canvas 2D rendering for the current view or whole
  field. Names, amounts, and percentages are hidden by default; amounts are
  never drawn, and company names/returns require explicit opt-in.
