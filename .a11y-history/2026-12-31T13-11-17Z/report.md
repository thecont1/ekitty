# Markdown Accessibility Audit

An audit of markdown documentation, run on 2026-12-31. Read the executive summary for the verdict, the priorities section for what to do first, and the findings tables for detail.

## Metadata

What was audited, with what, and under which settings.

| Field              | Value                                                |
| ------------------ | ---------------------------------------------------- |
| Date               | 2026-12-31                                           |
| Scope              | 2 items                                              |
| Skills run         | aria-specialist, contrast-master, keyboard-navigator |
| Tooling            | node v26.13.1                                        |
| Scan configuration | defaults, no config file found                       |
| Checks counted     | 21                                                   |

Audited:

- `client/src/components/PortfolioHeader.tsx`
- `client/src/index.css`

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

## What passed

21 checks ran and found nothing.

- All header controls use native button elements and are operable with Enter and Space.
- Dark-mode text contrast passes AA: main text 14.78:1, muted text 10.82:1, selected button text 16.03:1, positive P&L 9.57:1, and negative P&L 7.35:1.
- Focus indicators use a 2px outline with 3px offset and exceed 3:1 contrast in both themes: 16.38:1 light and 7.70:1 dark against the header background.
- Heading order is logical within the component: one h1 followed by h2 Review and h3 Costume filters.
- Interactive controls have accessible names, and decorative icons and SVG artwork are hidden from assistive technology.
- Interactive targets meet the 24×24px WCAG 2.2 minimum; controls specify min-h-11, with min-w-11 on icon-only buttons and larger costume targets.
- Light-mode text contrast passes AA: main text 16.60:1, muted text 9.75:1, selected button text 17.49:1, positive P&L 5.76:1, and negative P&L 5.79:1.
- Locally defined IDs are unique, and aria-controls, aria-labelledby, and the heading ID references resolve to their corresponding elements.
- Low-contrast decorative control borders are not required to identify these text-labelled buttons or their check-marked selected states.
- Native semantic elements are used appropriately; no redundant explicit roles are applied to header, buttons, or other native elements.
- No positive tabindex values or keyboard traps are present in the reviewed component.
- Portfolio view and question buttons expose dynamic aria-pressed states; summary, Review, and Find controls expose dynamic aria-expanded states.
- Selected Holdings/Transactions buttons include a visible 14px Check icon in addition to their background treatment; native button elements with aria-pressed expose state semantically.
- Selected-state Check icons exceed the 3:1 non-text contrast requirement against their selected button backgrounds.
- The Check icon inherits currentColor from the selected button, preserving a visible non-color selected-state indicator in normal and forced-colors modes.
- The costume group derives its accessible name from the visible Costume filters heading using aria-labelledby="portfolio-costume-filters-title".
- The header has a visible :focus-visible outline, and all buttons inherit the global visible focus treatment.
- The header is a named banner landmark, and the Review and Costume filters areas do not introduce unnecessary named region landmarks; no named section remains.
- The mobile Review button precedes the #portfolio-review panel in DOM order and exposes aria-expanded and aria-controls.
- The overflow-y-auto header has tabIndex={0}, making the scroll container reachable and scrollable by keyboard.
- The portfolio status message uses role="status" with aria-atomic="true", and header inertness reflects the inert prop.

## Needs a human

Items a skill could not decide, or could not check automatically.

- **keyboard-navigator**: Static code review was supplemented by browser keyboard scrolling and disclosure checks at 1440×900, 390×844, and 320×568.
- **aria-specialist**: Static source review was supplemented by browser checks for unique IDs, control state, disclosure order, and axe WCAG A/AA violations.
- **contrast-master**: Static source inspection and contrast calculations found no remaining contrast failures in the scoped header. The 40%-opacity disabled costume controls were excluded from contrast requirements because WCAG exempts inactive controls.
- **contrast-master**: Runtime browser emulation confirmed the selected view retains its checkmark in forced-colors mode; axe reported zero WCAG A/AA violations in light, dark, phone, and forced-colors checks.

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
    "client/src/components/PortfolioHeader.tsx",
    "client/src/index.css"
  ],
  "findings": [],
  "passed": [
    "All header controls use native button elements and are operable with Enter and Space.",
    "Dark-mode text contrast passes AA: main text 14.78:1, muted text 10.82:1, selected button text 16.03:1, positive P&L 9.57:1, and negative P&L 7.35:1.",
    "Focus indicators use a 2px outline with 3px offset and exceed 3:1 contrast in both themes: 16.38:1 light and 7.70:1 dark against the header background.",
    "Heading order is logical within the component: one h1 followed by h2 Review and h3 Costume filters.",
    "Interactive controls have accessible names, and decorative icons and SVG artwork are hidden from assistive technology.",
    "Interactive targets meet the 24×24px WCAG 2.2 minimum; controls specify min-h-11, with min-w-11 on icon-only buttons and larger costume targets.",
    "Light-mode text contrast passes AA: main text 16.60:1, muted text 9.75:1, selected button text 17.49:1, positive P&L 5.76:1, and negative P&L 5.79:1.",
    "Locally defined IDs are unique, and aria-controls, aria-labelledby, and the heading ID references resolve to their corresponding elements.",
    "Low-contrast decorative control borders are not required to identify these text-labelled buttons or their check-marked selected states.",
    "Native semantic elements are used appropriately; no redundant explicit roles are applied to header, buttons, or other native elements.",
    "No positive tabindex values or keyboard traps are present in the reviewed component.",
    "Portfolio view and question buttons expose dynamic aria-pressed states; summary, Review, and Find controls expose dynamic aria-expanded states.",
    "Selected Holdings/Transactions buttons include a visible 14px Check icon in addition to their background treatment; native button elements with aria-pressed expose state semantically.",
    "Selected-state Check icons exceed the 3:1 non-text contrast requirement against their selected button backgrounds.",
    "The Check icon inherits currentColor from the selected button, preserving a visible non-color selected-state indicator in normal and forced-colors modes.",
    "The costume group derives its accessible name from the visible Costume filters heading using aria-labelledby=\"portfolio-costume-filters-title\".",
    "The header has a visible :focus-visible outline, and all buttons inherit the global visible focus treatment.",
    "The header is a named banner landmark, and the Review and Costume filters areas do not introduce unnecessary named region landmarks; no named section remains.",
    "The mobile Review button precedes the #portfolio-review panel in DOM order and exposes aria-expanded and aria-controls.",
    "The overflow-y-auto header has tabIndex={0}, making the scroll container reachable and scrollable by keyboard.",
    "The portfolio status message uses role=\"status\" with aria-atomic=\"true\", and header inertness reflects the inert prop."
  ],
  "notes": [
    {
      "skill": "keyboard-navigator",
      "note": "Static code review was supplemented by browser keyboard scrolling and disclosure checks at 1440×900, 390×844, and 320×568."
    },
    {
      "skill": "aria-specialist",
      "note": "Static source review was supplemented by browser checks for unique IDs, control state, disclosure order, and axe WCAG A/AA violations."
    },
    {
      "skill": "contrast-master",
      "note": "Static source inspection and contrast calculations found no remaining contrast failures in the scoped header. The 40%-opacity disabled costume controls were excluded from contrast requirements because WCAG exempts inactive controls."
    },
    {
      "skill": "contrast-master",
      "note": "Runtime browser emulation confirmed the selected view retains its checkmark in forced-colors mode; axe reported zero WCAG A/AA violations in light, dark, phone, and forced-colors checks."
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
  "checks": 21,
  "generated": "2026-12-31",
  "template": "markdown"
}
```
