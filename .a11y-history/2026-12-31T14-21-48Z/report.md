# Markdown Accessibility Audit

An audit of markdown documentation, run on 2026-12-31. Read the executive summary for the verdict, the priorities section for what to do first, and the findings tables for detail.

## Metadata

What was audited, with what, and under which settings.

| Field              | Value                                                |
| ------------------ | ---------------------------------------------------- |
| Date               | 2026-12-31                                           |
| Scope              | 5 items                                              |
| Skills run         | aria-specialist, contrast-master, keyboard-navigator |
| Tooling            | node v26.13.1                                        |
| Scan configuration | defaults, no config file found                       |
| Checks counted     | 16                                                   |

Audited:

- `client/src/components/MrBungles.tsx`
- `client/src/components/PortfolioFieldControls.tsx`
- `client/src/components/PortfolioLegend.tsx`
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

## What passed

16 checks ran and found nothing.

- Decorative control icons, Mr. Bungles artwork, and checkmarks are hidden from assistive technology.
- Escape closes Mr. Bungles overlays and restores focus to the trigger.
- Forced-colors mode preserves a visible 2px Highlight outline for selected and expanded controls.
- Mr. Bungles exposes aria-expanded, aria-controls, aria-disabled, and a persistent polite status region.
- Mr. Bungles uses its visible utterance panel as a non-color expanded-state cue.
- Normal text and focus indicators meet WCAG AA contrast in both themes.
- Reduced transparency removes backdrop blur from the control bar, Mr. Bungles glass surface, privacy notice, and utterance.
- See all exposes aria-pressed; Settings and Guide expose aria-expanded; Guide conditionally references portfolio-legend.
- Selected and expanded field controls use 2px state rings exceeding 3:1 in light and dark modes.
- Settings, See all, theme, Guide, and Mr. Bungles remain native keyboard-operable buttons with visible focus rings.
- The Guide button conditionally references the mounted portfolio-legend panel.
- The control cluster tab order matches its visual order on desktop and phone layouts.
- The four field actions retain native button semantics and concise accessible names.
- The privacy notice and utterance controls are visible and hit-testable at 1440x900, 1024x768, 800x768, 390x844, 320x568, and 667x375.
- The transient privacy notice and utterance no longer add complementary landmarks.
- When keyboard focus leaves the Mr. Bungles root, an open utterance dismisses without restoring focus, preventing it from obscuring header controls.

## Needs a human

Items a skill could not decide, or could not check automatically.

- **keyboard-navigator**: Runtime verification used headless Chrome with a deterministic mocked Mr. Bungles reply; no provider settings or portfolio data were changed.
- **aria-specialist**: Static semantics review was supplemented by rendered-markup and browser interaction checks.
- **contrast-master**: Chrome emulation covered light, dark, forced-colors, and reduced-transparency modes; native OS contrast themes remain a manual follow-up.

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
    "client/src/components/PortfolioFieldControls.tsx",
    "client/src/components/PortfolioLegend.tsx",
    "client/src/index.css",
    "client/src/pages/Home.tsx"
  ],
  "findings": [],
  "passed": [
    "Decorative control icons, Mr. Bungles artwork, and checkmarks are hidden from assistive technology.",
    "Escape closes Mr. Bungles overlays and restores focus to the trigger.",
    "Forced-colors mode preserves a visible 2px Highlight outline for selected and expanded controls.",
    "Mr. Bungles exposes aria-expanded, aria-controls, aria-disabled, and a persistent polite status region.",
    "Mr. Bungles uses its visible utterance panel as a non-color expanded-state cue.",
    "Normal text and focus indicators meet WCAG AA contrast in both themes.",
    "Reduced transparency removes backdrop blur from the control bar, Mr. Bungles glass surface, privacy notice, and utterance.",
    "See all exposes aria-pressed; Settings and Guide expose aria-expanded; Guide conditionally references portfolio-legend.",
    "Selected and expanded field controls use 2px state rings exceeding 3:1 in light and dark modes.",
    "Settings, See all, theme, Guide, and Mr. Bungles remain native keyboard-operable buttons with visible focus rings.",
    "The Guide button conditionally references the mounted portfolio-legend panel.",
    "The control cluster tab order matches its visual order on desktop and phone layouts.",
    "The four field actions retain native button semantics and concise accessible names.",
    "The privacy notice and utterance controls are visible and hit-testable at 1440x900, 1024x768, 800x768, 390x844, 320x568, and 667x375.",
    "The transient privacy notice and utterance no longer add complementary landmarks.",
    "When keyboard focus leaves the Mr. Bungles root, an open utterance dismisses without restoring focus, preventing it from obscuring header controls."
  ],
  "notes": [
    {
      "skill": "keyboard-navigator",
      "note": "Runtime verification used headless Chrome with a deterministic mocked Mr. Bungles reply; no provider settings or portfolio data were changed."
    },
    {
      "skill": "aria-specialist",
      "note": "Static semantics review was supplemented by rendered-markup and browser interaction checks."
    },
    {
      "skill": "contrast-master",
      "note": "Chrome emulation covered light, dark, forced-colors, and reduced-transparency modes; native OS contrast themes remain a manual follow-up."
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
  "checks": 16,
  "generated": "2026-12-31",
  "template": "markdown"
}
```
