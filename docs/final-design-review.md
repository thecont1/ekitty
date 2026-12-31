# Final design review

Date: 2026-12-31
Scope: `main` at `e3b45a7`, followed by the fixes in `polish/final-design-review`.

## Reviewers

- Design director critique using the `critique` skill.
- Independent Impeccable-style design review.
- Independent Impeccable-style accessibility and responsive review.

## Verdict before polish

The core product passed the anti-AI-slop check: the ink-cat field, editorial typography, semantic color, and progressive disclosure felt cohesive and distinctive. The reviewers found two P1 accessibility issues on narrow/short viewports, one P1 mobile transaction-navigation issue, and several P2 accessibility and mobile-layout issues.

## Fixes completed

- Compacted the phone header and moved questions/guidance behind **Review**.
- Increased phone top clearance so every cat can be focused below the header.
- Made Guide a bottom sheet on phones with a sticky close control.
- Sized the phone detail sheet from the viewport minus the controls, allowing it to cover the header.
- Moved same-company purchase navigation inside the phone detail modal and made Next/Previous update the selected purchase.
- Added a skip link past the 80-cat tab sequence.
- Replaced divergent cat `aria-label` strings with visible label text plus an `sr-only` description.
- Included visible “Show me” text in the Mr. Bungles accessible name.
- Expanded switch hit areas to at least 44px without enlarging the visual track.
- Enforced a 44px minimum screen-space target in See all.
- Fixed dark-mode search placeholder contrast.
- Added a polite view-change announcement.
- Hid inline month labels while the pinned month row is visible.
- Updated theme-color and native `color-scheme` with the active theme.
- Restyled the 404 route to match Inkfield Menagerie.
- Follow-up review: clamped See all to a minimum readable scale so purchase targets stay at least 44px without overlapping; made focus placement use the full art/label/target union and deterministic collision scoring; kept the phone sheet open during same-company navigation; measured Guide's sticky-row scroll padding; restored focus from inside closing desktop details; routed every view change through a remounting status region; and moved the skip-link target after the cat list.

## Design health score after polish

|         # | Heuristic                         |     Score | Key issue                                                           |
| --------: | --------------------------------- | --------: | ------------------------------------------------------------------- |
|         1 | Visibility of System Status       |         4 | —                                                                   |
|         2 | Match System / Real World         |         4 | —                                                                   |
|         3 | User Control and Freedom          |         4 | —                                                                   |
|         4 | Consistency and Standards         |         4 | —                                                                   |
|         5 | Error Prevention                  |         3 | Import validation is strong; no undo for replacing a saved import.  |
|         6 | Recognition Rather Than Recall    |         4 | —                                                                   |
|         7 | Flexibility and Efficiency of Use |         3 | Keyboard access is complete; no roving cat navigation or shortcuts. |
|         8 | Aesthetic and Minimalist Design   |         4 | —                                                                   |
|         9 | Error Recovery                    |         3 | Errors are clear and non-blocking; recovery is manual retry.        |
|        10 | Help and Documentation            |         3 | Guide is discoverable and task-focused; no search.                  |
| **Total** |                                   | **36/40** | **Excellent — minor polish only**                                   |

## Anti-pattern verdict

**Pass for the core product.** Mr. Bungles’s glass mirror remains an intentional character-specific ornament rather than a product-wide visual language. It no longer blocks the financial field from meeting the plan’s legibility goals.

## Remaining human-only checks

- A real VoiceOver/NVDA session. Chromium’s accessibility tree, names, roles, focus order, and live regions were verified programmatically.
- The Phase 3 three-person comprehension test. The interface is ready for that test, but it has not been run with three unfamiliar people.

## Evidence

- `pnpm check`
- `pnpm test` — 198 tests across 27 files
- `pnpm build`
- Phase 1–4 Chromium regression suites
- Final-review Chromium suite covering compact headers, focus clearance, Guide/details sizing, mobile transaction navigation, label-in-name, skip link, switch hit areas, See all targets, view announcements, pinned month rows, 200% reflow/page scale, and the branded 404 route.
