/**
 * Inkfield Menagerie: the drawer is the only control surface; it stays quiet,
 * precise, and off-canvas until the visitor asks for the field’s accounting.
 */

import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { FileUp, ImageDown, Pause, Play } from "lucide-react";
import flagIcon from "@/assets/checkered-flag.svg";
import { VISUAL_LENS_COPY, type VisualLens } from "@/lib/portfolioVisuals";
import {
  MARKET_PROFILE_ORDER,
  MARKET_PROFILES,
  taxReviewDescription,
  type MarketProfile,
  type MarketProfileId,
} from "@shared/marketProfiles";
import { useState, type CSSProperties } from "react";

type ViewMode = "holdings" | "transactions";
type TaxFilter = "all" | "highlight" | "isolate";

type PortfolioDrawerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  visualLens: VisualLens;
  setVisualLens: (lens: VisualLens) => void;
  taxFilter: TaxFilter;
  setTaxFilter: (filter: TaxFilter) => void;
  showEtfs: boolean;
  setShowEtfs: (value: boolean) => void;
  marketId: MarketProfileId;
  setMarketId: (id: MarketProfileId) => void;
  marketProfile: MarketProfile;
  darkMode: boolean;
  etfLotCount: number;
  frozen: boolean;
  setFrozen: (value: boolean | ((current: boolean) => boolean)) => void;
  reducedMotion: boolean;
  showPnlBadges: boolean;
  setShowPnlBadges: (value: boolean) => void;
  showHalos: boolean;
  setShowHalos: (value: boolean) => void;
  showCostumes: boolean;
  setShowCostumes: (value: boolean) => void;
  onImportFile: (file?: File) => void;
  uploadNotice: { kind: "error" | "success"; message: string } | null;
  onSavePicture: (scope: "view" | "field") => Promise<void>;
  pictureBusy: boolean;
  pictureNotice: { kind: "error" | "success"; message: string } | null;
  pictureIncludeLabels: boolean;
  setPictureIncludeLabels: (value: boolean) => void;
  hasDates: boolean;
  onRestore: () => void;
  visibleKittyCount: number;
  loadedLotCount: number;
};

export default function PortfolioDrawer({
  open,
  onOpenChange,
  viewMode,
  setViewMode,
  visualLens,
  setVisualLens,
  taxFilter,
  setTaxFilter,
  showEtfs,
  setShowEtfs,
  marketId,
  setMarketId,
  marketProfile,
  darkMode,
  etfLotCount,
  frozen,
  setFrozen,
  reducedMotion,
  showPnlBadges,
  setShowPnlBadges,
  showHalos,
  setShowHalos,
  showCostumes,
  setShowCostumes,
  onImportFile,
  uploadNotice,
  onSavePicture,
  pictureBusy,
  pictureNotice,
  pictureIncludeLabels,
  setPictureIncludeLabels,
  hasDates,
  onRestore,
  visibleKittyCount,
  loadedLotCount,
}: PortfolioDrawerProps) {
  const [viewStatus, setViewStatus] = useState("");
  const directLabelClass = darkMode ? "text-stone-300!" : "";
  const directTextClass = darkMode ? "text-stone-300" : "text-stone-700";
  const directMutedClass = darkMode ? "text-stone-300" : "text-stone-600";
  const setOpen = (nextOpen: boolean) => {
    onOpenChange(nextOpen);
  };

  return (
    <Sheet modal open={open} onOpenChange={setOpen}>
      {/* The litterbox toggle itself renders in Home's consolidated icon
          cluster; this sheet only hosts the controls pane. */}
      <SheetContent
        id="portfolio-controls-pane"
        side="right"
        aria-modal="true"
        aria-describedby={undefined}
        style={
          darkMode
            ? ({ "--focus-ring": "#D8AE37" } as CSSProperties)
            : undefined
        }
        onOpenAutoFocus={event => {
          event.preventDefault();
          const content = event.currentTarget as HTMLElement | null;
          const firstControl = content?.querySelector<HTMLElement>(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
          );
          if (firstControl) {
            firstControl.focus();
            firstControl.setAttribute("data-drawer-entry-focus", "true");
            firstControl.addEventListener(
              "blur",
              () => firstControl.removeAttribute("data-drawer-entry-focus"),
              { once: true }
            );
          }
        }}
        onPointerDownOutside={event => {
          if (
            (event.target as Element | null)?.closest?.(
              '[aria-controls="portfolio-controls-pane"]'
            )
          )
            event.preventDefault();
        }}
        className={
          darkMode
            ? "z-[70] w-[min(468px,94vw)] gap-0 overflow-hidden border-l border-[#25383d] bg-[#101617] p-0 pt-[5rem] pb-[calc(4rem+env(safe-area-inset-bottom))] shadow-none sm:max-w-none [&>button]:right-3 [&>button]:top-3 [&>button]:grid [&>button]:h-11 [&>button]:w-11 [&>button]:place-items-center [&>button]:rounded-full [&>button]:opacity-100"
            : "z-[70] w-[min(468px,94vw)] gap-0 overflow-hidden border-l border-stone-200 bg-[#faf9f5] p-0 pt-[5rem] pb-[calc(4rem+env(safe-area-inset-bottom))] shadow-none sm:max-w-none [&>button]:right-3 [&>button]:top-3 [&>button]:grid [&>button]:h-11 [&>button]:w-11 [&>button]:place-items-center [&>button]:rounded-full [&>button]:opacity-100"
        }
      >
        <SheetTitle className="sr-only">Portfolio controls</SheetTitle>
        <div className="sr-only" role="status" aria-atomic="true">
          {pictureBusy ? "Preparing picture…" : (pictureNotice?.message ?? "")}
        </div>
        <div className="sr-only" role="status" aria-atomic="true">
          {uploadNotice?.message ?? ""}
        </div>
        <div className="sr-only" role="status" aria-atomic="true">
          {viewStatus}
        </div>
        <div className="space-y-7 overflow-y-auto px-6 pb-10 pt-6">
          <section aria-labelledby="drawer-view-title">
            <h3
              id="drawer-view-title"
              className={`control-label ${directLabelClass}`}
            >
              Portfolio view
            </h3>
            <div
              role="group"
              aria-label="Portfolio view"
              className="mt-3 grid grid-cols-2 gap-1 rounded-xl border border-stone-200 bg-white p-1 dark:border-[#49636a] dark:bg-[#142022]"
            >
              {(
                [
                  ["holdings", "Holdings"],
                  ["transactions", "Transactions"],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={viewMode === mode}
                  onClick={() => {
                    setViewMode(mode);
                    setViewStatus(`${label} view selected.`);
                  }}
                  className={
                    viewMode === mode
                      ? "min-h-11 rounded-lg bg-stone-900 px-2 py-2 font-mono text-[12px] font-semibold text-white dark:bg-stone-100 dark:text-stone-900"
                      : "min-h-11 rounded-lg px-2 py-2 font-mono text-[12px] font-semibold text-stone-600 transition hover:text-stone-900 dark:text-stone-300 dark:hover:text-stone-100"
                  }
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between font-mono text-[12px]">
              <span className={directTextClass}>
                {visibleKittyCount} kitties · {loadedLotCount} total lots
              </span>
            </div>
            {viewMode === "transactions" && (
              <p
                className={`mt-2 font-mono text-[12px] leading-4 ${directTextClass}`}
              >
                ← older · scroll in any direction · newer →
              </p>
            )}
          </section>
          <section
            aria-labelledby="drawer-instruments-title"
            className="rounded-xl border border-stone-200 bg-white px-4 py-3"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3
                  id="drawer-instruments-title"
                  className="control-label text-stone-600"
                >
                  Instruments
                </h3>
                <label
                  htmlFor="show-etfs"
                  className="mt-1 block font-mono text-[12px] text-stone-700"
                >
                  Include ETFs
                </label>
                <p className="mt-1 font-mono text-[12px] text-stone-600">
                  {showEtfs
                    ? `Shares + ${etfLotCount} ETF lots visible.`
                    : `${etfLotCount} ETF lots hidden; field recomposed.`}
                </p>
              </div>
              <Switch
                id="show-etfs"
                checked={showEtfs}
                onCheckedChange={setShowEtfs}
              />
            </div>
          </section>
          <section aria-labelledby="drawer-market-title">
            <h3
              id="drawer-market-title"
              className={`control-label ${directLabelClass}`}
            >
              Market
            </h3>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {MARKET_PROFILE_ORDER.map(id => {
                const profile = MARKET_PROFILES[id];
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={marketId === id}
                    onClick={() => setMarketId(id)}
                    className={
                      marketId === id
                        ? "min-h-11 rounded-xl bg-stone-900 px-3 py-2 text-left font-mono text-[12px] text-white shadow-sm"
                        : "min-h-11 rounded-xl border border-stone-200 bg-white px-3 py-2 text-left font-mono text-[12px] text-stone-600 transition hover:border-stone-400 hover:text-stone-900"
                    }
                  >
                    <span className="block font-semibold">{profile.label}</span>
                    <span
                      className={
                        marketId === id
                          ? "mt-1 block text-[12px] text-stone-300"
                          : "mt-1 block text-[12px] text-stone-600"
                      }
                    >
                      {taxReviewDescription(profile)}
                    </span>
                  </button>
                );
              })}
            </div>
            <p
              className={`mt-2 font-mono text-[12px] leading-4 ${directMutedClass}`}
            >
              Re-dresses currency, grouping, dates, and the aged-loss flag.
              Numbers never change.
            </p>
          </section>
          <section aria-labelledby="drawer-visual-lens-title">
            <h3
              id="drawer-visual-lens-title"
              className={`control-label ${directLabelClass}`}
            >
              Visual lens
            </h3>
            <div className="mt-3 grid gap-2">
              {(
                Object.entries(VISUAL_LENS_COPY) as [
                  VisualLens,
                  (typeof VISUAL_LENS_COPY)[VisualLens],
                ][]
              ).map(([lens, copy]) => (
                <button
                  key={lens}
                  type="button"
                  aria-pressed={visualLens === lens}
                  onClick={() => setVisualLens(lens)}
                  className={
                    visualLens === lens
                      ? "min-h-11 rounded-xl bg-stone-900 px-3 py-2 text-left font-mono text-[12px] text-white shadow-sm"
                      : "min-h-11 rounded-xl border border-stone-200 bg-white px-3 py-2 text-left font-mono text-[12px] text-stone-600 transition hover:border-stone-400 hover:text-stone-900"
                  }
                >
                  <span className="block font-semibold">{copy.label}</span>
                  <span
                    className={
                      visualLens === lens
                        ? "mt-1 block text-[12px] text-stone-300"
                        : "mt-1 block text-[12px] text-stone-600"
                    }
                  >
                    {copy.color}
                  </span>
                </button>
              ))}
            </div>
            <p
              className={`mt-2 font-mono text-[12px] leading-4 ${directMutedClass}`}
            >
              One lens controls size, pigment, and emphasis together. Portfolio
              impact is the default.
            </p>
          </section>
          <section aria-labelledby="drawer-tax-lens-title">
            <h3
              id="drawer-tax-lens-title"
              className={`control-label ${directLabelClass}`}
            >
              Tax-loss lens
            </h3>
            <div className="mt-3 grid grid-cols-3 rounded-xl border border-stone-200 bg-white p-1">
              {(
                [
                  ["all", "All"],
                  ["highlight", "Mark"],
                  ["isolate", "Only"],
                ] as const
              ).map(([filter, label]) => (
                <button
                  key={filter}
                  type="button"
                  aria-pressed={taxFilter === filter}
                  onClick={() => setTaxFilter(filter)}
                  className={
                    taxFilter === filter
                      ? "rounded-lg bg-[#D8AE37] px-1 py-2.5 font-mono text-[12px] text-stone-900 shadow-sm"
                      : "rounded-lg px-1 py-2.5 font-mono text-[12px] text-stone-700 transition hover:text-stone-900"
                  }
                >
                  {label}
                </button>
              ))}
            </div>
            <p
              className={`mt-2 font-mono text-[12px] leading-4 ${directMutedClass}`}
            >
              {marketProfile.taxReviewAgeDays !== null
                ? `Gold rings flag loss lots dated ${marketProfile.taxReviewAgeDays}+ days ago.`
                : "This market profile has no age-based loss flag; the lens stays inert."}
            </p>
          </section>
          <section aria-labelledby="drawer-motion-title">
            <div className="flex items-center justify-between">
              <h3
                id="drawer-motion-title"
                className={`control-label ${directLabelClass}`}
              >
                Field motion
              </h3>
              <button
                type="button"
                onClick={() => setFrozen(current => !current)}
                disabled={reducedMotion}
                aria-disabled={reducedMotion}
                title={
                  reducedMotion
                    ? "Paused by your system reduced-motion setting"
                    : undefined
                }
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 font-mono text-[12px] uppercase tracking-[.08em] text-stone-600 transition hover:border-stone-400 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-stone-200"
              >
                {reducedMotion ? (
                  <Pause aria-hidden="true" size={11} />
                ) : frozen ? (
                  <Play aria-hidden="true" size={11} />
                ) : (
                  <Pause aria-hidden="true" size={11} />
                )}
                {reducedMotion
                  ? "Reduced motion"
                  : frozen
                    ? "Resume"
                    : "Freeze"}
              </button>
            </div>
            {reducedMotion && (
              <p
                className={`mt-2 font-mono text-[12px] leading-4 ${directTextClass}`}
              >
                Your system prefers reduced motion, so the field stays still.
                Turn that off in your OS settings to animate.
              </p>
            )}
          </section>
          <section aria-labelledby="drawer-accessibility-title">
            <h3
              id="drawer-accessibility-title"
              className={`control-label ${directLabelClass}`}
            >
              Accessibility
            </h3>
            <div className="mt-1 flex items-center justify-between gap-4 rounded-xl border border-stone-200 bg-white px-4 py-3">
              <div>
                <label
                  htmlFor="show-pnl-badges"
                  className="block font-mono text-[12px] text-stone-700"
                >
                  Show +/− badges
                </label>
                <p className="mt-1 font-mono text-[12px] leading-4 text-stone-600">
                  Marks profit/loss without relying on colour.
                </p>
              </div>
              <Switch
                id="show-pnl-badges"
                checked={showPnlBadges}
                onCheckedChange={setShowPnlBadges}
              />
            </div>
          </section>
          <section aria-labelledby="drawer-ornaments-title">
            <h3
              id="drawer-ornaments-title"
              className={`control-label ${directLabelClass}`}
            >
              Field ornaments
            </h3>
            <div className="mt-1 flex items-center justify-between gap-4 rounded-xl border border-stone-200 bg-white px-4 py-3">
              <div>
                <label
                  htmlFor="show-halos"
                  className="block font-mono text-[12px] text-stone-700"
                >
                  Show emphasis halos
                </label>
                <p className="mt-1 font-mono text-[12px] leading-4 text-stone-600">
                  Dashed ring on loss cats, solid on gains. Off by default —
                  they read as visual noise in a dense field.
                </p>
              </div>
              <Switch
                id="show-halos"
                checked={showHalos}
                onCheckedChange={setShowHalos}
              />
            </div>
            <div className="mt-2 flex items-center justify-between gap-4 rounded-xl border border-stone-200 bg-white px-4 py-3">
              <div>
                <label
                  htmlFor="show-costumes"
                  className="block font-mono text-[12px] text-stone-700"
                >
                  Costumes
                </label>
                <p className="mt-1 font-mono text-[12px] leading-4 text-stone-600">
                  One story per cat; an ETF basket may join it. Pigment and size
                  stay unchanged.
                </p>
              </div>
              <Switch
                id="show-costumes"
                checked={showCostumes}
                onCheckedChange={setShowCostumes}
              />
            </div>
          </section>
          <section aria-labelledby="drawer-csv-title">
            <h3
              id="drawer-csv-title"
              className={`control-label ${directLabelClass}`}
            >
              Portfolio CSV
            </h3>
            <label
              htmlFor="portfolio-csv-file"
              className="mt-3 flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-stone-400 bg-white px-4 py-4 transition hover:border-stone-600 hover:bg-stone-50 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--focus-ring)]"
              onDragOver={event => event.preventDefault()}
              onDrop={event => {
                event.preventDefault();
                onImportFile(event.dataTransfer.files[0]);
              }}
            >
              <span>
                <span className="block font-mono text-[12px] font-semibold text-stone-900">
                  Use my CSV
                </span>
                <span
                  id="csv-format-help"
                  className="mt-1 block font-mono text-[12px] text-stone-700"
                >
                  company · buy_qty · avg_price · current_price · optional
                  prev_close_price · txn_date
                </span>
              </span>
              <FileUp
                aria-hidden="true"
                focusable="false"
                size={18}
                className="text-stone-600"
              />
              <input
                id="portfolio-csv-file"
                type="file"
                accept=".csv,text/csv"
                aria-label="Use my CSV"
                aria-describedby="csv-format-help"
                className="sr-only"
                onChange={event => {
                  onImportFile(event.target.files?.[0]);
                  event.currentTarget.value = "";
                }}
              />
            </label>
            {uploadNotice && (
              <p
                className={
                  uploadNotice.kind === "error"
                    ? darkMode
                      ? "mt-2 font-mono text-[12px] leading-4 text-[#ff6b6b]"
                      : "mt-2 font-mono text-[12px] leading-4 text-[#c52222]"
                    : darkMode
                      ? "mt-2 font-mono text-[12px] leading-4 text-[#4ade80]"
                      : "mt-2 font-mono text-[12px] leading-4 text-emerald-700"
                }
              >
                {uploadNotice.message}
              </p>
            )}
            {!hasDates && (
              <p
                className={`mt-2 font-mono text-[12px] leading-4 ${directMutedClass}`}
              >
                Import dated lots to activate literal month placement and year
                badges.
              </p>
            )}
            <button
              type="button"
              onClick={onRestore}
              className={`mt-3 inline-flex items-center gap-2 font-mono text-[12px] ${directTextClass} transition ${darkMode ? "hover:text-stone-100" : "hover:text-stone-900"}`}
            >
              <img
                src={flagIcon}
                alt=""
                width="16"
                height="16"
                className="h-4 w-4"
              />{" "}
              Reload portfolio.csv
            </button>
          </section>
          <section
            aria-labelledby="drawer-picture-title"
            aria-busy={pictureBusy}
          >
            <h3
              id="drawer-picture-title"
              className={`control-label ${directLabelClass}`}
            >
              Save picture
            </h3>
            <p
              id="picture-privacy-note"
              className={`mt-2 font-mono text-[12px] leading-4 ${directMutedClass}`}
            >
              Names, amounts, and percentages are hidden by default. Amounts are
              never included.
            </p>
            <div
              className="mt-3 flex items-center justify-between gap-4 rounded-xl border border-stone-200 bg-white px-4 py-3"
              style={
                darkMode
                  ? ({ "--focus-ring": "#1f1a15" } as CSSProperties)
                  : undefined
              }
            >
              <label
                htmlFor="picture-labels"
                className="block font-mono text-[12px] text-stone-700"
              >
                Include company names and returns
              </label>
              <Switch
                id="picture-labels"
                checked={pictureIncludeLabels}
                onCheckedChange={setPictureIncludeLabels}
                aria-describedby="picture-privacy-note"
              />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {(
                [
                  ["view", "Save current view"],
                  ["field", "Save whole field"],
                ] as const
              ).map(([scope, label]) => (
                <button
                  key={scope}
                  type="button"
                  data-picture-scope={scope}
                  aria-disabled={pictureBusy || visibleKittyCount === 0}
                  onClick={() => {
                    if (!pictureBusy && visibleKittyCount > 0)
                      void onSavePicture(scope);
                  }}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-stone-900 px-3 py-2 font-mono text-[12px] font-semibold text-white transition active:scale-[.98] disabled:cursor-wait disabled:opacity-60"
                >
                  <ImageDown aria-hidden="true" size={16} />
                  {label}
                </button>
              ))}
            </div>
            {pictureNotice && (
              <p
                className={
                  pictureNotice.kind === "error"
                    ? darkMode
                      ? "mt-2 font-mono text-[12px] leading-4 text-[#ff6b6b]"
                      : "mt-2 font-mono text-[12px] leading-4 text-[#c52222]"
                    : darkMode
                      ? "mt-2 font-mono text-[12px] leading-4 text-[#4ade80]"
                      : "mt-2 font-mono text-[12px] leading-4 text-emerald-700"
                }
              >
                {pictureNotice.message}
              </p>
            )}
          </section>
          <section
            className={`border-t pt-4 font-mono text-[12px] leading-5 ${darkMode ? "border-[#49636a] text-stone-300" : "border-stone-300 text-stone-700"}`}
          >
            <p>
              <a
                href="/privacy"
                className="underline decoration-current underline-offset-2"
              >
                Privacy policy
              </a>
            </p>
            <p className="mt-2">
              © 2026 Mahesh Shantaram /{" "}
              <a
                href="https://thecontrarian.in"
                target="_blank"
                rel="noreferrer"
                className="underline decoration-current underline-offset-2"
              >
                thecontrarian.in
              </a>
            </p>
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}
