## Design Context

### Users

Non-technical, privacy-conscious individual investors reviewing their own locally supplied CSV. Give equal design priority to all supported markets — India, the United States, Singapore, and the United Kingdom — while retaining India as the default locale. Their job is to understand holdings, performance, concentration, transaction history, and loss-review flags at a glance without entering a conventional dashboard. The interface should make them feel calm, in control, confident, and quietly delighted.

### Brand Personality

**Observant, affectionate, exacting.** The main brand voice speaks like a considered gallery label: direct, precise, low-ego, and action-led. It is playful but never frivolous, and it avoids tutorial language, generic product slogans, and financial hype. Privacy comes first, market neutrality second, and playful legible beauty third. Mr. Bungles is a separate regal, click-only persona; his voice must never leak into the core product UI.

### Aesthetic Direction

**Inkfield Menagerie:** minimal editorial information art on a sovereign white or warm-white field, with charcoal ink, hand-drawn cats as information marks, restrained financial color, generous negative space, and progressive disclosure. Use Fraunces sparingly for editorial emphasis and DM Mono for numbers, dates, labels, and controls. Support both light and dark themes as complete token sets, not filters.

There are no external reference sites or apps. The project’s own `ideas.md`, `TECH-SPEC.md`, and `AGENTS.md` are the authoritative references. Explicitly avoid dashboards, tickers, logins, trading-terminal aesthetics, chart-heavy fintech patterns, generic AI visual clichés, and decoration that does not encode meaning.

Semantic color is fixed: gains use alpine/emerald green, losses use clay/rose red, Catkin Gold `#D8AE37` is reserved for tax collars, focus rings, and key emphasis, violet is reserved for verified daily-move text, and brass tones are reserved for costume art. Social sharing follows the related **Inkfield Spotlight** direction: centered editorial typography, oversized ink cats, warm-white space, and minimal text.

### Design Principles

1. **Privacy and data honesty before presentation.** Keep portfolio parsing, calculation, and storage local by default. Never invent financial facts; missing data is a missing mark, not an estimate.
2. **Let the canvas stay sovereign.** Keep the five essential controls compact and labelled, reveal exact figures on click, and keep overlays temporary and subordinate to the field.
3. **Encode meaning through embodiment.** Size, pigment, stroke, collar, costume, halo, and motion must communicate real portfolio properties. Every visual channel needs a legend or accessible equivalent.
4. **Use playful craft with restraint.** Favor organic asymmetry, hand-drawn precision, generous spacing, and purposeful motion. Avoid ornamental noise, reserved-color misuse, and UI that promises more than it does.
5. **Treat WCAG 2.2 AAA as the design floor.** Use semantic native controls, full keyboard access, descriptive screen-reader labels, visible focus, reduced-motion equivalents, non-color cues, and generous target sizes. Validate contrast, reflow, and assistive-technology behavior rather than relying on visual inspection alone.
