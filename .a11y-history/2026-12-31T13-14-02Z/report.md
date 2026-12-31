# Markdown Accessibility Audit

An audit of markdown documentation, run on 2026-12-31. Read the executive summary for the verdict, the priorities section for what to do first, and the findings tables for detail.

## Metadata

What was audited, with what, and under which settings.

| Field              | Value                                                |
| ------------------ | ---------------------------------------------------- |
| Date               | 2026-12-31                                           |
| Scope              | 3 items                                              |
| Skills run         | aria-specialist, contrast-master, keyboard-navigator |
| Tooling            | node v26.13.1                                        |
| Scan configuration | defaults, no config file found                       |
| Checks counted     | 19                                                   |

Audited:

- `client/src/components/PortfolioDrawer.tsx`
- `client/src/components/ui/sheet.tsx`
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

19 checks ran and found nothing.

- Close is 44 by 44 pixels; drawer buttons use at least 44px minimum height; switch hit areas are expanded to 44 by 44 pixels.
- Close is the first element rendered inside SheetContent when closeFirst is enabled.
- DOM control order follows the visual section order, with footer links last.
- Decorative checkmarks and icons are hidden from assistive technology.
- Focus indicators pass 3:1 against the light drawer, dark drawer, and dark selected-state background.
- Footer links receive a 2px focus-visible outline with a 3px offset from the global anchor rule.
- Instruments, Visual lens, and Markets expose programmatically associated group names through aria-labelledby.
- Native buttons, links, inputs, and switches provide keyboard operability without positive tabindex values.
- Native buttons, links, switches, and the file input retain their native semantics and accessible names.
- No remaining measured contrast failures were found in the reviewed selection controls.
- Selected controls expose dynamic aria-pressed states.
- Selected-state text passes 4.5:1 in light and dark modes, including smaller description text.
- The Radix Dialog Content supplies modal focus containment and Escape dismissal.
- The checkmark inherits currentColor and is not suppressed in forced-colors mode.
- The dialog title is h2 and its subsection headings are h3, preserving a logical heading hierarchy.
- The entry-focused Both control receives a visible outline.
- The visually hidden CSV input retains keyboard access, with a visible focus-within outline on its label.
- Visual lens and Markets selected buttons render a non-color checkmark alongside aria-pressed.
- onOpenAutoFocus explicitly skips Close and focuses the first instrument control, Both.

## Needs a human

Items a skill could not decide, or could not check automatically.

- **keyboard-navigator**: Static review was supplemented by browser checks at 1440x900, 390x844, and 320x568: autofocus landed on Both, Shift+Tab reached Close, and the footer Privacy policy link showed a visible keyboard focus ring.
- **aria-specialist**: Browser checks confirmed the expected section order and zero axe WCAG A/AA violations in light, dark, and phone layouts.
- **contrast-master**: The selected-state gold ring is a redundant cue; the checkmark and aria-pressed state carry the selection independently of color.
- **contrast-master**: Runtime browser checks confirmed zero axe WCAG A/AA violations in light, dark, phone, and forced-colors contexts.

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
    "client/src/components/PortfolioDrawer.tsx",
    "client/src/components/ui/sheet.tsx",
    "client/src/index.css"
  ],
  "findings": [],
  "passed": [
    "Close is 44 by 44 pixels; drawer buttons use at least 44px minimum height; switch hit areas are expanded to 44 by 44 pixels.",
    "Close is the first element rendered inside SheetContent when closeFirst is enabled.",
    "DOM control order follows the visual section order, with footer links last.",
    "Decorative checkmarks and icons are hidden from assistive technology.",
    "Focus indicators pass 3:1 against the light drawer, dark drawer, and dark selected-state background.",
    "Footer links receive a 2px focus-visible outline with a 3px offset from the global anchor rule.",
    "Instruments, Visual lens, and Markets expose programmatically associated group names through aria-labelledby.",
    "Native buttons, links, inputs, and switches provide keyboard operability without positive tabindex values.",
    "Native buttons, links, switches, and the file input retain their native semantics and accessible names.",
    "No remaining measured contrast failures were found in the reviewed selection controls.",
    "Selected controls expose dynamic aria-pressed states.",
    "Selected-state text passes 4.5:1 in light and dark modes, including smaller description text.",
    "The Radix Dialog Content supplies modal focus containment and Escape dismissal.",
    "The checkmark inherits currentColor and is not suppressed in forced-colors mode.",
    "The dialog title is h2 and its subsection headings are h3, preserving a logical heading hierarchy.",
    "The entry-focused Both control receives a visible outline.",
    "The visually hidden CSV input retains keyboard access, with a visible focus-within outline on its label.",
    "Visual lens and Markets selected buttons render a non-color checkmark alongside aria-pressed.",
    "onOpenAutoFocus explicitly skips Close and focuses the first instrument control, Both."
  ],
  "notes": [
    {
      "skill": "keyboard-navigator",
      "note": "Static review was supplemented by browser checks at 1440x900, 390x844, and 320x568: autofocus landed on Both, Shift+Tab reached Close, and the footer Privacy policy link showed a visible keyboard focus ring."
    },
    {
      "skill": "aria-specialist",
      "note": "Browser checks confirmed the expected section order and zero axe WCAG A/AA violations in light, dark, and phone layouts."
    },
    {
      "skill": "contrast-master",
      "note": "The selected-state gold ring is a redundant cue; the checkmark and aria-pressed state carry the selection independently of color."
    },
    {
      "skill": "contrast-master",
      "note": "Runtime browser checks confirmed zero axe WCAG A/AA violations in light, dark, phone, and forced-colors contexts."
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
  "checks": 19,
  "generated": "2026-12-31",
  "template": "markdown"
}
```
