# Web Accessibility Audit

An audit of web content, run on 2026-12-31. Read the executive summary for the verdict, the priorities section for what to do first, and the findings tables for detail.

## Metadata

What was audited, with what, and under which settings.

| Field              | Value                          |
| ------------------ | ------------------------------ |
| Date               | 2026-12-31                     |
| Scope              | 6 items                        |
| Skills run         | accessibility-lead             |
| Tooling            | node v26.13.1                  |
| Scan configuration | defaults, no config file found |
| Checks counted     | 11                             |

Audited:

- `client/src/components/CatGlyph.tsx`
- `client/src/components/MrBungles.tsx`
- `client/src/components/MrBunglesSetupDialog.tsx`
- `client/src/components/PortfolioField.tsx`
- `client/src/index.css`
- `client/src/lib/mrBunglesSettings.ts`

## Executive summary

Pass. No critical or serious findings.

The headline numbers for this run.

| Measure                          | Value         |
| -------------------------------- | ------------- |
| Score                            | 96 out of 100 |
| Grade                            | A             |
| Findings                         | 1             |
| Blocking (critical plus serious) | 0             |
| Verdict                          | Pass          |

## Severity breakdown

Counts by severity, highest impact first.

| Severity | Count | What it means                             |
| -------- | ----: | ----------------------------------------- |
| critical |     0 | Blocks a person from completing the task  |
| serious  |     0 | Major barrier with a difficult workaround |
| moderate |     1 | Real friction, workaround exists          |
| minor    |     0 | Noticeable but rarely blocking            |

## Findings

1 finding.

### Moderate (1)

Each row names the rule, the criterion it fails, where it is, and what to change.

| Rule     | WCAG    | Location                                      | Problem                                                                                                                                       | Fix                                                                                                                                                             |
| -------- | ------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `KN-005` | 2.4.3 A | client/src/components/PortfolioField.tsx:2069 | The focus-opened See all preview remains after every cat in DOM order, so Tab traverses the remaining field before reaching preview controls. | Provide an explicit keyboard path from the triggering cat into the preview, or restructure preview placement so its controls follow the trigger in focus order. |

## Remediation priorities

The remaining moderate or minor finding can follow in normal work.

## What passed

10 checks ran and found nothing.

- API-key visibility uses a stable accessible name with aria-pressed.
- Automated axe WCAG A/AA scan of the open setup dialog returned no violations.
- Dark-mode trigger focus uses the theme focus token; label and input boundaries meet contrast requirements.
- Filter changes restore focus before removing an open preview.
- Keyboard-focused previews are announced without announcing pointer-only hovers.
- Mr. Bungles trigger exposes dialog-specific aria-controls and aria-expanded state.
- Muted filtered kitties are removed from sequential focus in See all and cannot open previews.
- Native modal dialog provides modal semantics, inert background, focus containment, Escape handling, and focus return.
- Provider setup fields have persistent labels, required indicators, native constraints, field-specific errors, an alerted error summary, and associated inline messages.
- Save and clear feedback use persistent polite status regions.

## Needs a human

Items a skill could not decide, or could not check automatically.

- **accessibility-lead**: The API key is intentionally stored unencrypted in browser local storage because the user explicitly required local persistence. The UI discloses this and Clear setup removes it.
- **accessibility-lead**: The parent onAsk callback saves setup before requesting commentary, so the Save & ask path persists locally despite the dialog delegating that action.
- **accessibility-lead**: Real VoiceOver/NVDA testing remains a human follow-up.

## Next steps

1. Keep the current checks in continuous integration so this does not regress.
2. Re-audit when the interface changes materially, or quarterly.
3. Confirm the automated result with a manual screen reader and keyboard pass.

Automated checks find a minority of accessibility barriers. A passing score is a floor, not a guarantee.

## Findings data

The merged findings, embedded so the next run can compute a delta without parsing this document.

```json a11y-findings
{
  "skills": ["accessibility-lead"],
  "scope": [
    "client/src/components/CatGlyph.tsx",
    "client/src/components/MrBungles.tsx",
    "client/src/components/MrBunglesSetupDialog.tsx",
    "client/src/components/PortfolioField.tsx",
    "client/src/index.css",
    "client/src/lib/mrBunglesSettings.ts"
  ],
  "findings": [
    {
      "rule": "KN-005",
      "wcag": "2.4.3 A",
      "severity": "moderate",
      "location": "client/src/components/PortfolioField.tsx:2069",
      "summary": "The focus-opened See all preview remains after every cat in DOM order, so Tab traverses the remaining field before reaching preview controls.",
      "fix": "Provide an explicit keyboard path from the triggering cat into the preview, or restructure preview placement so its controls follow the trigger in focus order.",
      "evidence": "The preview motion.section is rendered after the complete cat list.",
      "component": "See all info-card preview",
      "foundBy": ["accessibility-lead"]
    }
  ],
  "passed": [
    "API-key visibility uses a stable accessible name with aria-pressed.",
    "Automated axe WCAG A/AA scan of the open setup dialog returned no violations.",
    "Dark-mode trigger focus uses the theme focus token; label and input boundaries meet contrast requirements.",
    "Filter changes restore focus before removing an open preview.",
    "Keyboard-focused previews are announced without announcing pointer-only hovers.",
    "Mr. Bungles trigger exposes dialog-specific aria-controls and aria-expanded state.",
    "Muted filtered kitties are removed from sequential focus in See all and cannot open previews.",
    "Native modal dialog provides modal semantics, inert background, focus containment, Escape handling, and focus return.",
    "Provider setup fields have persistent labels, required indicators, native constraints, field-specific errors, an alerted error summary, and associated inline messages.",
    "Save and clear feedback use persistent polite status regions."
  ],
  "notes": [
    {
      "skill": "accessibility-lead",
      "note": "The API key is intentionally stored unencrypted in browser local storage because the user explicitly required local persistence. The UI discloses this and Clear setup removes it."
    },
    {
      "skill": "accessibility-lead",
      "note": "The parent onAsk callback saves setup before requesting commentary, so the Save & ask path persists locally despite the dialog delegating that action."
    },
    {
      "skill": "accessibility-lead",
      "note": "Real VoiceOver/NVDA testing remains a human follow-up."
    }
  ],
  "counts": {
    "critical": 0,
    "serious": 0,
    "moderate": 1,
    "minor": 0
  },
  "components": [],
  "score": 96,
  "grade": "A",
  "penalty": 2,
  "checks": 11,
  "generated": "2026-12-31",
  "template": "web"
}
```
