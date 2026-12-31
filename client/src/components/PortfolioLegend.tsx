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
    ? "border-[#49636a] bg-[#142022] text-stone-100"
    : "border-stone-300 bg-[#fcfcfb] text-stone-800";
  const muted = darkMode ? "text-stone-300" : "text-stone-700";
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
      className={`portfolio-overlay-column fixed z-50 overflow-y-auto rounded-xl border p-4 shadow-[0_18px_46px_-28px_rgba(41,37,36,.55)] ${panel}`}
      style={{
        top: panelTop,
        maxHeight: `calc(100dvh - ${panelTop + 100}px)`,
        scrollPaddingTop: titleRowHeight,
      }}
    >
      <div
        ref={titleRowRef}
        className="sticky top-0 z-10 -mx-4 -mt-4 flex items-center justify-between gap-3 bg-inherit px-4 pb-2 pt-4"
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
      <ul
        className={`portfolio-prose mt-2 space-y-3 text-[14px] leading-6 ${muted}`}
      >
        <li className="font-semibold text-current">
          Active lens · {copy.label}
        </li>
        <li>{copy.size}</li>
        <li>{copy.color}</li>
        {viewMode === "transactions" && (
          <li>
            Each kitty is one purchase. Higher means more gained, lower means
            more lost, within that month. Gains appear above the zero line and
            losses below it. Months run left to right; purchases without a date
            sit in No date.
          </li>
        )}
        <li>Dashed ring on loss cats — shown when emphasis halos are on.</li>
        <li>Smallest kitties are drawn at a minimum size.</li>
        <li>Deep losses · at least 25% below cost.</li>
        <li>Bangers · return above 30%.</li>
        <li>
          Moved ±5% day · verified previous-close move of at least 5% in one
          trading day.
        </li>
        <li>Tax review · the active market&apos;s aged-loss flag.</li>
        <li className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="ml-3 grid h-4 w-4 shrink-0 place-items-center rounded-full border border-stone-900 bg-white text-[12px] font-bold text-stone-900"
          >
            ±
          </span>
          <span>plus/minus badge · profit/loss without relying on colour</span>
        </li>
        <li className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="ml-3 h-4 w-4 shrink-0 rounded-full border-2 border-stone-900 bg-[#D8AE37]"
          />
          <span>{taxReviewDescription(marketProfile)}</span>
        </li>
        <li className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="ml-3 w-5 shrink-0 text-center font-semibold text-[#7c3aed] dark:text-[#a78bfa]"
          >
            ↓
          </span>
          <span>
            violet day line · price moved at least 2% since the previous close
          </span>
        </li>
      </ul>
      <div className={`portfolio-prose mt-4 text-[14px] leading-6 ${muted}`}>
        <h3 className="font-semibold text-current">Expressions</h3>
        <ul className="mt-2 space-y-3">
          {(["content", "neutral", "worried"] as KittyExpression[]).map(
            expression => (
              <li key={expression} className="portfolio-costume-row">
                <span
                  aria-hidden="true"
                  className="grid h-[48px] w-[48px] shrink-0 place-items-center"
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
                  <span className="mt-1 block text-[13px] leading-5">
                    {KITTY_EXPRESSION_LEGEND[expression].description}
                  </span>
                </span>
              </li>
            )
          )}
        </ul>
        <p className="mt-3 text-[12px] leading-5">
          Hover, focus, or tap a kitty for one blink and paw dip. Only visible
          kitties bob, by no more than 2px; Freeze and reduced motion keep them
          still.
        </p>
      </div>
      <div className={`portfolio-prose mt-4 text-[14px] leading-6 ${muted}`}>
        <div className="flex min-h-11 items-center justify-between gap-3">
          <button
            type="button"
            aria-expanded={costumeLibraryOpen}
            aria-controls="portfolio-costume-library"
            onClick={() => setCostumeLibraryOpen(current => !current)}
            className="flex min-h-11 min-w-0 items-center gap-2 text-left text-sm font-semibold text-current outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
          >
            <ChevronDown
              aria-hidden="true"
              className={`h-4 w-4 shrink-0 transition-transform ${costumeLibraryOpen ? "" : "-rotate-90"}`}
            />
            <span id="costume-library-title">Costume library</span>
          </button>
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
        <div id="portfolio-costume-library" hidden={!costumeLibraryOpen}>
          <p className="mt-2 text-[12px] leading-5">
            One main costume, in this priority order; the ETF basket may join
            it. Gold collars remain tax flags.
          </p>
          <ul className="mt-2 space-y-4">
            {COSTUME_ORDER.filter(
              id => COSTUME_LEGEND[id][viewMode] != null
            ).map(id => (
              <li key={id} className="portfolio-costume-row">
                <span
                  aria-hidden="true"
                  className="grid h-[72px] w-[72px] shrink-0 place-items-center"
                >
                  <PortfolioKittySvg
                    stroke={darkMode ? "#d8e1df" : "#353b38"}
                    fill="transparent"
                    fillOpacity={0}
                    strokeWidth={2.4}
                    costumes={[id]}
                    darkMode={darkMode}
                    className="h-[72px] w-[72px] overflow-visible"
                  />
                </span>
                <span className="min-w-0 break-words">
                  <span className="text-[14px] font-semibold leading-5 text-current">
                    {COSTUME_LEGEND[id].label}
                  </span>
                  <span className="mt-1 block text-[13px] leading-5">
                    {COSTUME_LEGEND[id][viewMode]}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div
        className={`portfolio-prose mt-3 space-y-3 border-t pt-3 text-[14px] leading-6 ${muted} ${darkMode ? "border-[#49636a]/50" : "border-stone-200"}`}
      >
        <p>
          Focus, hover, or tap Mr. Bungles to read his privacy notice. The first
          click only confirms it; the next click sends a small portfolio digest
          to your connected AI provider. No conversation is opened.
        </p>
        <p>
          AI commentary is not personal financial advice; verify decisions with
          a qualified adviser.
        </p>
        <p>
          <a
            href="/privacy"
            className="underline decoration-current underline-offset-2 outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
          >
            Read the privacy policy
          </a>
        </p>
        <p>
          © 2026 Mahesh Shantaram /{" "}
          <a
            href="https://thecontrarian.in"
            target="_blank"
            rel="noreferrer"
            className="underline decoration-current underline-offset-2 outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
          >
            thecontrarian.in
          </a>
        </p>
      </div>
    </aside>
  );
}
