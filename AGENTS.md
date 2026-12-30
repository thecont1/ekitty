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
- The five icon actions use one adaptive labelled bar: top right on desktop,
  full width at the bottom on phones. Start clears search/tax filters and
  returns to the largest holding or latest purchase month; See all fits the
  field and restores the prior scroll position.
- Transactions uses literal month columns with gains above a shared zero line
  and losses below it. Undated purchases live only in a final `No date` column.
  Clicking a purchase focuses its company without moving any cat; previous/next
  controls reach same-company purchases that are off-screen.
- The pink Mickey pointer replaces the native cursor only while its overlay
  is mounted and active (`data-mouse-cursor`); reduced motion, touch, drawer
  focus, and window blur always restore the native cursor.
