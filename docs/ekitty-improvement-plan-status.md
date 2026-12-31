# ekitty improvement plan — status

Source: `ekitty-improvement-plan.md`, version 2, written against `9f36caf` on 2026-12-30.
Reconciled: 2026-12-31 after Phase 4 and final design polish.

## Phase 1 — Holdings

- [x] At 1280×720, 1440×900, 1920×1080 and 390×844, all 80 cats are present with zero intersecting boxes.
- [x] Portfolios of 0, 1, 5 and 200 holdings, equal weights, one dominant holding and all-zero weights pass without `NaN` or missing cats.
- [x] Two runs on the same input give identical positions.
- [x] For cats above the minimum size, area ratio matches value ratio within 1%.
- [x] The largest holding is fully visible on opening.
- [x] Every cat can be scrolled fully clear of the header, icon bar and Find field.
- [x] In a real browser, clicking the centre of every cat, once scrolled into view, selects that cat.
- [x] Trackpad, touch, mouse drag and keyboard each reach all four edges.
- [x] Selecting a cat moves no other cat.
- [x] All four icon actions work on desktop and phone.

Evidence: `packField.test.ts`, Phase 1 Chromium suite, and final focus-clearance checks.

## Phase 2 — Transactions

- [x] All 185 purchases are present, none overlap, and each sits inside its own month at desktop and phone sizes.
- [x] Every gain is above the line and every loss below it. On the live file that is 61 above and 124 below.
- [x] The opening screen contains the latest purchase, and no empty month lies to its right.
- [x] The ₹0 purchase does not affect any other cat's size.
- [x] An undated purchase appears only under “No date”.
- [x] A 60-month history places every purchase in its true month.
- [x] The current month is identifiable at every scroll position.

Evidence: `packField.test.ts`, Phase 2 Chromium suite, and pinned-month-row checks.

## Phase 3 — five-second opening

- [x] A new visitor at both screen sizes sees the headline, view switch, icon bar and no open panel.
- [x] Every headline and filter count matches a unit-tested calculation.
- [x] Changing the computer's date does not change the displayed price date.
- [x] A changed CSV appears on the next normal reload.
- [x] Every action works by keyboard, with visible focus.
- [ ] Three people unfamiliar with ekitty can each name the largest holding, say whether the portfolio is up or down, and discover that the field scrolls.

The final item requires real participants and has not been performed.

## Phase 4 — cat feelings

- [x] Each expression has a legend entry and accessible text.
- [x] Gains and losses can be distinguished in greyscale.
- [x] A default shared picture contains no company names, amounts or percentages.

Evidence: expression unit/component tests, Phase 4 Chromium suite, greyscale captures, and PNG text-call checks.

## Final review

- [x] Capture before and after screenshots of both views at 390×844, 1280×720, 1440×900 and 1920×1080, in light, dark and reduced-motion modes.
- [x] Test with a keyboard.
- [ ] Test with a real screen reader. Chromium accessibility-tree, accessible-name, focus-order, modal-isolation, and live-region checks passed; VoiceOver/NVDA has not been run.
- [x] Check 200% browser zoom/reflow. Both CDP page scale at 200% and a 640×400 functional reflow equivalent passed after the final polish.
- [x] Update `README.md`, `TECH-SPEC.md`, `AGENTS.md`, `.impeccable.md` and the legend to match the new layout, controls and day-move line.
- [x] Run `pnpm check`, `pnpm test` and `pnpm build`.

## Final polish

- [x] Run the design critique and two independent Impeccable-style reviews.
- [x] Fix the P1 narrow/short-viewport focus and detail-sheet issues.
- [x] Fix mobile transaction navigation inside the modal.
- [x] Fix label-in-name, skip-link, switch-target, See all target, placeholder contrast, and view-announcement issues.
- [x] Recheck purchase-target non-overlap, focus collision placement, phone navigation persistence, Guide scroll padding, desktop focus restoration, all view-status paths, and the post-list skip target.
- [x] Record the review and remaining human-only checks in `docs/final-design-review.md`.
