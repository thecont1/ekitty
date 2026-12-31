# Web Accessibility Audit

An audit of web content, run on 2026-12-31. Read the executive summary for the verdict, the priorities section for what to do first, and the findings tables for detail.

## Metadata

What was audited, with what, and under which settings.

| Field              | Value                                                |
| ------------------ | ---------------------------------------------------- |
| Date               | 2026-12-31                                           |
| Scope              | 4 items                                              |
| Skills run         | aria-specialist, contrast-master, keyboard-navigator |
| Tooling            | node v26.13.1                                        |
| Scan configuration | defaults, no config file found                       |
| Checks counted     | 23                                                   |

Audited:

- `client/src/components/MrBungles.tsx`
- `client/src/components/PortfolioHeader.tsx`
- `client/src/index.css`
- `client/src/pages/Home.tsx`

## Executive summary

Pass. No critical or serious findings.

The headline numbers for this run.

| Measure                          | Value          |
| -------------------------------- | -------------- |
| Score                            | 100 out of 100 |
| Grade                            | A              |
| Findings                         | 0              |
| Blocking (critical plus serious) | 0              |
| Verdict                          | Pass           |

## Severity breakdown

Counts by severity, highest impact first.

| Severity | Count | What it means                             |
| -------- | ----: | ----------------------------------------- |
| critical |     0 | Blocks a person from completing the task  |
| serious  |     0 | Major barrier with a difficult workaround |
| moderate |     0 | Real friction, workaround exists          |
| minor    |     0 | Noticeable but rarely blocking            |

## Findings

No findings. Every check listed under "What passed" ran and came back clean.

## Remediation priorities

Nothing to remediate.

## Delta tracking

Movement since the previous report.

| Change     | Count |
| ---------- | ----: |
| Fixed      |     2 |
| New        |     0 |
| Persistent |     0 |
| Regressed  |     0 |

Score moved from 93 to 100.

## What passed

23 checks ran and found nothing.

- Against Catkin Gold #D8AE37, the dark under-stroke contrasts 8.47:1, preserving cursor visibility where the pink stroke alone would not.
- Against Mr. Bungles' #ff1493 horns, the #111827 under-stroke contrasts 4.88:1 and distinguishes the cursor outline from the horn fill.
- Cursor pink #ff1493 contrasts 3.64:1 with the white field and 5.02:1 with the dark #101617 field, meeting the 3:1 non-text requirement.
- Cursor visibility passes on representative control surfaces: 3.45:1 on #faf9f5, 3.54:1 on #fcfcfb, 4.58:1 on #142022, and 4.79:1 on #1c191c using pink, with the dark under-stroke providing the boundary on light gold-tinted surfaces.
- Focus-visible outlines remain defined globally and on the summary container and Mr. Bungles trigger; removing overflow-hidden from the trigger allows its outline to render outside the circular boundary.
- Mr. Bungles busy, error, and reply updates are announced through an existing polite atomic status region.
- Mr. Bungles outline contrast passes 3:1 against standard light and dark field backgrounds, and the visible text label remains after removal of the mirror and glass surface.
- Mr. Bungles retains Escape dismissal and focus restoration, and its notice and response controls use native interactive elements.
- Tab order follows DOM order: skip link, portfolio summary, Mr. Bungles, field controls, search, and portfolio field; no positive tabindex values were introduced.
- The #111827 under-stroke contrasts 17.74:1 with white and 4.88:1 with the pink cursor, maintaining a visible boundary on light surfaces.
- The Mr. Bungles artwork and visible label are hidden from assistive technology inside the named trigger.
- The Mr. Bungles trigger uses a native button, an accessible name, dynamic aria-expanded, and a valid aria-controls target.
- The cursor overlay is aria-hidden, pointer-events-none, and hidden for reduced motion, touch, and drawer-open states.
- The cursor uses fixed positioning with z-index 75, above the header and control cluster; the cursor is deactivated while the drawer is open.
- The custom cursor remains aria-hidden and pointer-events-none, so its increased z-index cannot intercept clicks or keyboard interaction.
- The custom mouse cursor overlay is decorative, pointer-events-none, and aria-hidden.
- The enlarged Mr. Bungles trigger remains a native button with an accessible name, description, expanded state, and keyboard activation; it remains focusable while busy.
- The screen-reader privacy description accurately states that clicking sends the portfolio digest immediately without a confirmation step.
- The skip link remains first in tab order and moves focus to a programmatically focusable target after the field.
- The summary padding change preserves horizontal space for the toggle and focus indicators in both collapsed and expanded states.
- The summary toggle and review control have existing, unique controlled elements.
- The summary toggle remains a native button with an accessible name, aria-expanded, and aria-controls targeting the hidden summary region; collapsing the summary leaves toggle focus intact.
- The summary toggle uses a native button with an accessible name, dynamic aria-expanded, and a valid aria-controls target.

## Needs a human

Items a skill could not decide, or could not check automatically.

- **keyboard-navigator**: Static source review; browser tab traversal and computed styles were verified separately with Playwright.
- **aria-specialist**: Static review of the final uncommitted UI diff; browser verification was performed separately.
- **contrast-master**: Ratios were calculated with the WCAG 2 relative-luminance formula and representative rendered states were checked separately with Playwright.

## Next steps

1. Keep the current checks in continuous integration so this does not regress.
2. Re-audit when the interface changes materially, or quarterly.
3. Confirm the automated result with a manual screen reader and keyboard pass.

Automated checks find a minority of accessibility barriers. A passing score is a floor, not a guarantee.

## Findings data

The merged findings, embedded so the next run can compute a delta without parsing this document.

```json a11y-findings
{
  "skills": ["aria-specialist", "contrast-master", "keyboard-navigator"],
  "scope": [
    "client/src/components/MrBungles.tsx",
    "client/src/components/PortfolioHeader.tsx",
    "client/src/index.css",
    "client/src/pages/Home.tsx"
  ],
  "findings": [],
  "passed": [
    "Against Catkin Gold #D8AE37, the dark under-stroke contrasts 8.47:1, preserving cursor visibility where the pink stroke alone would not.",
    "Against Mr. Bungles' #ff1493 horns, the #111827 under-stroke contrasts 4.88:1 and distinguishes the cursor outline from the horn fill.",
    "Cursor pink #ff1493 contrasts 3.64:1 with the white field and 5.02:1 with the dark #101617 field, meeting the 3:1 non-text requirement.",
    "Cursor visibility passes on representative control surfaces: 3.45:1 on #faf9f5, 3.54:1 on #fcfcfb, 4.58:1 on #142022, and 4.79:1 on #1c191c using pink, with the dark under-stroke providing the boundary on light gold-tinted surfaces.",
    "Focus-visible outlines remain defined globally and on the summary container and Mr. Bungles trigger; removing overflow-hidden from the trigger allows its outline to render outside the circular boundary.",
    "Mr. Bungles busy, error, and reply updates are announced through an existing polite atomic status region.",
    "Mr. Bungles outline contrast passes 3:1 against standard light and dark field backgrounds, and the visible text label remains after removal of the mirror and glass surface.",
    "Mr. Bungles retains Escape dismissal and focus restoration, and its notice and response controls use native interactive elements.",
    "Tab order follows DOM order: skip link, portfolio summary, Mr. Bungles, field controls, search, and portfolio field; no positive tabindex values were introduced.",
    "The #111827 under-stroke contrasts 17.74:1 with white and 4.88:1 with the pink cursor, maintaining a visible boundary on light surfaces.",
    "The Mr. Bungles artwork and visible label are hidden from assistive technology inside the named trigger.",
    "The Mr. Bungles trigger uses a native button, an accessible name, dynamic aria-expanded, and a valid aria-controls target.",
    "The cursor overlay is aria-hidden, pointer-events-none, and hidden for reduced motion, touch, and drawer-open states.",
    "The cursor uses fixed positioning with z-index 75, above the header and control cluster; the cursor is deactivated while the drawer is open.",
    "The custom cursor remains aria-hidden and pointer-events-none, so its increased z-index cannot intercept clicks or keyboard interaction.",
    "The custom mouse cursor overlay is decorative, pointer-events-none, and aria-hidden.",
    "The enlarged Mr. Bungles trigger remains a native button with an accessible name, description, expanded state, and keyboard activation; it remains focusable while busy.",
    "The screen-reader privacy description accurately states that clicking sends the portfolio digest immediately without a confirmation step.",
    "The skip link remains first in tab order and moves focus to a programmatically focusable target after the field.",
    "The summary padding change preserves horizontal space for the toggle and focus indicators in both collapsed and expanded states.",
    "The summary toggle and review control have existing, unique controlled elements.",
    "The summary toggle remains a native button with an accessible name, aria-expanded, and aria-controls targeting the hidden summary region; collapsing the summary leaves toggle focus intact.",
    "The summary toggle uses a native button with an accessible name, dynamic aria-expanded, and a valid aria-controls target."
  ],
  "notes": [
    {
      "skill": "keyboard-navigator",
      "note": "Static source review; browser tab traversal and computed styles were verified separately with Playwright."
    },
    {
      "skill": "aria-specialist",
      "note": "Static review of the final uncommitted UI diff; browser verification was performed separately."
    },
    {
      "skill": "contrast-master",
      "note": "Ratios were calculated with the WCAG 2 relative-luminance formula and representative rendered states were checked separately with Playwright."
    }
  ],
  "counts": {
    "critical": 0,
    "serious": 0,
    "moderate": 0,
    "minor": 0
  },
  "components": [],
  "score": 100,
  "grade": "A",
  "penalty": 0,
  "checks": 23,
  "generated": "2026-12-31",
  "template": "web"
}
```
