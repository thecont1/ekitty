import { useEffect, useRef, useState, type RefObject } from "react";
import { ChevronDown, X } from "lucide-react";
import { VISUAL_LENS_COPY, type VisualLens } from "@/lib/portfolioVisuals";
import {
  COSTUME_LEGEND,
  COSTUME_ORDER,
  type PortfolioView,
} from "@/lib/portfolioCostumes";
import {
  DEFAULT_MARKET_PROFILE,
  taxReviewDescription,
  type MarketProfile,
} from "@shared/marketProfiles";
import PortfolioKittySvg from "./PortfolioKittySvg";
import {
  KITTY_EXPRESSION_LEGEND,
  type KittyExpression,
} from "@/lib/kittyExpressions";

/**
 * "How to read the field" legend.
 *
 * Opens beneath the consolidated icon cluster on desktop and as a bottom sheet
 * on phones. The parent closes any open kitty detail card before opening this
 * panel so the two overlays never render together.
 */
export default function PortfolioLegend({
  darkMode,
  onClose,
  visualLens,
  panelRef,
  viewMode = "holdings",
  showCostumes = true,
  onShowCostumesChange,
  marketProfile = DEFAULT_MARKET_PROFILE,
}: {
  darkMode: boolean;
  onClose: () => void;
  visualLens: VisualLens;
  panelRef?: RefObject<HTMLElement | null>;
  viewMode?: PortfolioView;
  showCostumes?: boolean;
  onShowCostumesChange: (show: boolean) => void;
  marketProfile?: MarketProfile;
}) {
  const copy = VISUAL_LENS_COPY[visualLens];
  const panel = darkMode
    ? "border-[#607d85] bg-[#142022] text-stone-100"
    : "border-stone-500 bg-[#fcfcfb] text-stone-800";
  const muted = darkMode ? "text-stone-300" : "text-stone-700";
  const sectionBorder = darkMode ? "border-[#607d85]" : "border-stone-500";
  const sectionDivider = darkMode ? "divide-[#607d85]" : "divide-stone-500";
  const [panelTop, setPanelTop] = useState(140);
  const [titleRowHeight, setTitleRowHeight] = useState(64);
  const [costumeLibraryOpen, setCostumeLibraryOpen] = useState(false);
  const titleRowRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const header = document.getElementById("ekitty-header");
    const controls = document.getElementById("ekitty-field-controls");
    if (!header || !controls) return;
    const measure = () => {
      const anchor = window.innerWidth <= 767 ? header : controls;
      setPanelTop(Math.ceil(anchor.getBoundingClientRect().bottom + 12));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    observer.observe(controls);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  useEffect(() => {
    const row = titleRowRef.current;
    if (!row) return;
    const measure = () =>
      setTitleRowHeight(Math.ceil(row.getBoundingClientRect().height) + 8);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    return () => observer.disconnect();
  }, []);

  return (
    <aside
      ref={panelRef}
      aria-labelledby="portfolio-legend-title"
      tabIndex={0}
      className={`portfolio-overlay-column fixed z-50 overflow-y-auto rounded-xl border p-0 shadow-[0_18px_46px_-28px_rgba(41,37,36,.55)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] ${panel}`}
      style={{
        top: panelTop,
        maxHeight: `calc(100dvh - ${panelTop + 100}px)`,
        scrollPaddingTop: titleRowHeight,
      }}
    >
      <div
        ref={titleRowRef}
        className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-inherit px-5 pb-3 pt-5"
      >
        <h2
          id="portfolio-legend-title"
          className="font-serif text-xl leading-tight"
        >
          How to read the field
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close portfolio legend"
          className="grid min-h-11 min-w-11 place-items-center rounded-full"
        >
          <X aria-hidden="true" size={16} />
        </button>
      </div>
      <div
        className={`portfolio-prose px-5 pb-5 pt-4 text-[14px] leading-6 ${muted}`}
      >
        <section aria-labelledby="help-active-lens-title">
          <h3
            id="help-active-lens-title"
            className="text-[14px] font-semibold text-current"
          >
            Active lens
          </h3>
          <div
            className={`mt-3 rounded-xl border bg-stone-100 p-4 text-stone-800 dark:border-[#607d85] dark:bg-stone-800 dark:text-stone-100 ${sectionBorder}`}
          >
            <p className="font-serif text-[19px] font-medium leading-tight text-current">
              {copy.label}
            </p>
            <dl className="mt-4 grid gap-3 text-[13px] leading-5">
              <div className="grid grid-cols-[52px_minmax(0,1fr)] gap-3">
                <dt className="font-semibold text-current">Size</dt>
                <dd>{copy.size}</dd>
              </div>
              <div className="grid grid-cols-[52px_minmax(0,1fr)] gap-3">
                <dt className="font-semibold text-current">Colour</dt>
                <dd>{copy.color}</dd>
              </div>
              <div className="grid grid-cols-[52px_minmax(0,1fr)] gap-3">
                <dt className="font-semibold text-current">Halo</dt>
                <dd>{copy.emphasis}</dd>
              </div>
            </dl>
            <p
              className={`mt-4 border-t pt-3 text-[12px] leading-5 ${sectionBorder}`}
            >
              Smallest kitties are drawn at a minimum size.
            </p>
          </div>
          {viewMode === "transactions" && (
            <p className="mt-3 text-[13px] leading-5">
              Each kitty is one purchase. Higher means more gained, lower means
              more lost, within that month. Gains appear above the zero line and
              losses below it. Months run left to right; purchases without a
              date sit in No date.
            </p>
          )}
        </section>

        <section
          aria-labelledby="help-marks-title"
          className={`border-t pt-5 ${sectionBorder}`}
        >
          <h3
            id="help-marks-title"
            className="text-[14px] font-semibold text-current"
          >
            Marks &amp; signals
          </h3>
          <ul className={`mt-2 divide-y ${sectionDivider}`}>
            <li className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
              <span
                aria-hidden="true"
                className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-stone-900 bg-white text-[12px] font-bold text-stone-900 dark:border-stone-100 dark:bg-stone-100 dark:text-stone-900"
              >
                ±
              </span>
              <p>
                <span className="font-semibold text-current">
                  plus/minus badge
                </span>{" "}
                · profit/loss without relying on colour
              </p>
            </li>
            <li className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
              <span
                aria-hidden="true"
                className="mt-0.5 h-5 w-5 shrink-0 rounded-full border-2 border-dashed border-current"
              />
              <p>
                <span className="font-semibold text-current">
                  Dashed ring on loss cats
                </span>{" "}
                — shown when emphasis halos are on.
              </p>
            </li>
            <li className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
              <span
                aria-hidden="true"
                className="mt-0.5 h-5 w-5 shrink-0 rounded-full border-2 border-stone-900 bg-[#D8AE37] dark:border-stone-100"
              />
              <p>
                <span className="font-semibold text-current">Gold collar</span>{" "}
                · {taxReviewDescription(marketProfile)}
              </p>
            </li>
            <li className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
              <span
                aria-hidden="true"
                className="mt-0.5 w-5 shrink-0 text-center text-[16px] font-semibold text-[#7c3aed] dark:text-[#a78bfa]"
              >
                ↓
              </span>
              <p>
                <span className="font-semibold text-current">
                  violet day line
                </span>{" "}
                · price moved at least 2% since the previous close
              </p>
            </li>
          </ul>
        </section>

        <section
          aria-labelledby="help-filters-title"
          className={`border-t pt-5 ${sectionBorder}`}
        >
          <h3
            id="help-filters-title"
            className="text-[14px] font-semibold text-current"
          >
            Review filters
          </h3>
          <dl className="mt-3 grid gap-3 text-[13px] leading-5">
            <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-3">
              <dt className="font-semibold text-current">Deep losses</dt>
              <dd>At least 25% below cost.</dd>
            </div>
            <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-3">
              <dt className="font-semibold text-current">Bangers</dt>
              <dd>Return above 30%.</dd>
            </div>
            <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-3">
              <dt className="font-semibold text-current">Moved ±5% day</dt>
              <dd>
                Verified previous-close move of at least 5% in one trading day.
              </dd>
            </div>
            <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-3">
              <dt className="font-semibold text-current">Tax review</dt>
              <dd>The active market&apos;s aged-loss flag.</dd>
            </div>
          </dl>
        </section>
        <section
          aria-labelledby="help-expressions-title"
          className={`border-t pt-5 ${sectionBorder}`}
        >
          <h3
            id="help-expressions-title"
            className="text-[14px] font-semibold text-current"
          >
            Expressions
          </h3>
          <ul className="mt-3 grid gap-3">
            {(["content", "neutral", "worried"] as KittyExpression[]).map(
              expression => (
                <li
                  key={expression}
                  className="grid grid-cols-[48px_minmax(0,1fr)] items-center gap-3"
                >
                  <span
                    aria-hidden="true"
                    className="grid h-[48px] w-[48px] place-items-center"
                  >
                    <PortfolioKittySvg
                      stroke={darkMode ? "#d8e1df" : "#353b38"}
                      fill="transparent"
                      fillOpacity={0}
                      strokeWidth={2.4}
                      expression={expression}
                      darkMode={darkMode}
                      className="h-[48px] w-[48px] overflow-visible"
                    />
                  </span>
                  <span className="min-w-0 break-words">
                    <span className="block text-[14px] font-semibold leading-5 text-current">
                      {KITTY_EXPRESSION_LEGEND[expression].label}
                    </span>
                    <span className="mt-0.5 block text-[13px] leading-5">
                      {KITTY_EXPRESSION_LEGEND[expression].description}
                    </span>
                  </span>
                </li>
              )
            )}
          </ul>
          <p className="mt-3 text-[12px] leading-5">
            Hover, focus, or tap a kitty for one blink and paw dip. Only visible
            kitties bob, by no more than 2px; Freeze and reduced motion keep
            them still.
          </p>
        </section>
        <section
          aria-labelledby="help-costumes-title"
          className={`border-t pt-5 ${sectionBorder}`}
        >
          <div className="flex min-h-11 items-center justify-between gap-3">
            <h3
              id="help-costumes-title"
              className="text-[14px] font-semibold text-current"
            >
              Costumes
            </h3>
            <button
              type="button"
              role="switch"
              aria-checked={showCostumes}
              aria-label="Show costumes"
              title={showCostumes ? "Turn costumes off" : "Turn costumes on"}
              onClick={() => onShowCostumesChange(!showCostumes)}
              className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-full outline-none transition hover:-translate-y-0.5 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] active:scale-95"
            >
              <svg
                aria-hidden="true"
                xmlns="http://www.w3.org/2000/svg"
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-7 w-7"
              >
                <path
                  d={
                    showCostumes
                      ? "M16 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"
                      : "M8 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"
                  }
                />
                <path d="M2 6m0 6a6 6 0 0 1 6 -6h8a6 6 0 0 1 6 6v0a6 6 0 0 1 -6 6h-8a6 6 0 0 1 -6 -6z" />
              </svg>
            </button>
          </div>
          <button
            type="button"
            aria-expanded={costumeLibraryOpen}
            aria-controls="portfolio-costume-library"
            onClick={() => setCostumeLibraryOpen(current => !current)}
            className="mt-1 flex min-h-11 w-full min-w-0 items-center gap-2 rounded-lg text-left text-[13px] font-semibold text-current outline-none transition hover:bg-stone-100 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] dark:hover:bg-stone-800"
          >
            <ChevronDown
              aria-hidden="true"
              className={`h-4 w-4 shrink-0 transition-transform ${costumeLibraryOpen ? "" : "-rotate-90"}`}
            />
            <span id="costume-library-title">Costume library</span>
          </button>
          <div id="portfolio-costume-library" hidden={!costumeLibraryOpen}>
            <p className="mt-2 text-[12px] leading-5">
              One main costume, in this priority order; the ETF basket may join
              it. Gold collars remain tax flags.
            </p>
            <ul className="mt-3 grid gap-3">
              {COSTUME_ORDER.filter(
                id => COSTUME_LEGEND[id][viewMode] != null
              ).map(id => (
                <li
                  key={id}
                  className="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-3"
                >
                  <span
                    aria-hidden="true"
                    className="grid h-[64px] w-[64px] place-items-center"
                  >
                    <PortfolioKittySvg
                      stroke={darkMode ? "#d8e1df" : "#353b38"}
                      fill="transparent"
                      fillOpacity={0}
                      strokeWidth={2.4}
                      costumes={[id]}
                      darkMode={darkMode}
                      className="h-[64px] w-[64px] overflow-visible"
                    />
                  </span>
                  <span className="min-w-0 break-words">
                    <span className="text-[14px] font-semibold leading-5 text-current">
                      {COSTUME_LEGEND[id].label}
                    </span>
                    <span className="mt-0.5 block text-[13px] leading-5">
                      {COSTUME_LEGEND[id][viewMode]}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          aria-labelledby="help-privacy-title"
          className={`border-t pt-5 ${sectionBorder}`}
        >
          <h3
            id="help-privacy-title"
            className="text-[14px] font-semibold text-current"
          >
            Privacy &amp; advice
          </h3>
          <div className="mt-3 space-y-3 text-[13px] leading-5">
            <p>
              Focus, hover, or tap Mr. Bungles to read his privacy notice. The
              first click only confirms it; the next click sends a small
              portfolio digest to your connected AI provider. No conversation is
              opened.
            </p>
            <p>
              AI commentary is not personal financial advice; verify decisions
              with a qualified adviser.
            </p>
            <p className="flex flex-wrap gap-x-4 gap-y-2">
              <a
                href="/privacy"
                className="underline decoration-current underline-offset-2 outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
              >
                Read the privacy policy
              </a>
              <a
                href="https://thecontrarian.in"
                target="_blank"
                rel="noreferrer"
                className="underline decoration-current underline-offset-2 outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
              >
                thecontrarian.in
              </a>
            </p>
            <p className="text-[12px]">© 2026 Mahesh Shantaram</p>
          </div>
        </section>
      </div>
    </aside>
  );
}
