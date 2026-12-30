import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles, X } from "lucide-react";
import { CatGlyph, type VisiblePoint } from "@/components/CatGlyph";
import { usePackedField } from "@/hooks/usePackedField";
import {
  formatKittyDayMove,
  formatKittyReturn,
  measureKittyLabelsWhenReady,
  type KittyLabelMeasurement,
} from "@/lib/kittyLabels";
import {
  centerCatScroll,
  fitFieldScale,
  getHoldingsFieldOptions,
  type PackedCat,
} from "@/lib/packField";
import {
  ageInDays,
  formatCurrency,
  formatPrice,
  type PortfolioPoint,
} from "@/lib/portfolio";
import type { CostumeId } from "@/lib/portfolioCostumes";
import { getPortfolioOverlayTheme } from "@/lib/portfolioOverlayTheme";
import {
  getKittyEmphasis,
  getKittyPigment,
  type DerivedHolding,
  type VisualLens,
} from "@/lib/portfolioVisuals";
import {
  formatMarketDate,
  formatMarketNumber,
  type MarketProfile,
} from "@shared/marketProfiles";

export type HoldingsFieldHandle = {
  start: () => void;
  focusCat: (id: string) => void;
  toggleSeeAll: () => void;
};

type HoldingsFieldProps = {
  points: PortfolioPoint[];
  visualsById: Map<string, DerivedHolding>;
  costumesById: Map<string, CostumeId[]>;
  visualLens: VisualLens;
  taxFilter: "all" | "highlight" | "isolate";
  marketProfile: MarketProfile;
  darkMode: boolean;
  showBadges: boolean;
  showHalos: boolean;
  showCostumes: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onCloseDetails: () => void;
  searchTerm: string;
  activeMatchId?: string;
  isWorldFit: boolean;
  onWorldFitChange: (value: boolean) => void;
  frozen: boolean;
  reducedMotion: boolean;
};

type DragState = {
  pointerId: number;
  startX: number;
  startY: number;
  scrollLeft: number;
  scrollTop: number;
  moved: boolean;
};

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function MetricRow({
  label,
  value,
  theme,
}: {
  label: string;
  value: string;
  theme: ReturnType<typeof getPortfolioOverlayTheme>;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1 text-[12px]">
      <span className={theme.muted}>{label}</span>
      <span
        className={`whitespace-nowrap font-mono tabular-nums ${theme.value}`}
      >
        {value}
      </span>
    </div>
  );
}

const HoldingsField = forwardRef<HoldingsFieldHandle, HoldingsFieldProps>(
  function HoldingsField(
    {
      points,
      visualsById,
      costumesById,
      visualLens,
      taxFilter,
      marketProfile,
      darkMode,
      showBadges,
      showHalos,
      showCostumes,
      selectedId,
      onSelect,
      onCloseDetails,
      searchTerm,
      activeMatchId,
      isWorldFit,
      onWorldFitChange,
      frozen,
      reducedMotion,
    },
    ref
  ) {
    const [sceneSize, setSceneSize] = useState({
      width: window.innerWidth,
      height: window.innerHeight,
    });
    const [labelState, setLabelState] = useState<{
      key: string;
      metrics: Record<string, KittyLabelMeasurement>;
    } | null>(null);
    const [scrollPosition, setScrollPosition] = useState({ left: 0, top: 0 });
    const [dragging, setDragging] = useState(false);
    const scrollerRef = useRef<HTMLElement | null>(null);
    const dragRef = useRef<DragState | null>(null);
    const suppressClickRef = useRef(false);
    const savedScrollRef = useRef({ left: 0, top: 0 });
    const previousFitRef = useRef(false);
    const pendingCatRef = useRef<string | null>(null);
    const openedDataRef = useRef<string | null>(null);
    const detailsHeadingRef = useRef<HTMLHeadingElement | null>(null);
    const previousSelectedRef = useRef<string | null>(null);
    const previousDetailsOpenRef = useRef(false);

    useEffect(() => {
      const update = () =>
        setSceneSize({ width: window.innerWidth, height: window.innerHeight });
      update();
      window.addEventListener("resize", update);
      return () => window.removeEventListener("resize", update);
    }, []);

    const maxLabelWidth = sceneSize.width < 640 ? 160 : 190;
    const labelKey = `${marketProfile.id}:${maxLabelWidth}:${points.map(point => point.id).join("|")}`;
    useEffect(() => {
      let cancelled = false;
      measureKittyLabelsWhenReady(
        points,
        marketProfile,
        maxLabelWidth,
        document
      ).then(metrics => {
        if (!cancelled) setLabelState({ key: labelKey, metrics });
      });
      return () => {
        cancelled = true;
      };
    }, [points, marketProfile, maxLabelWidth, labelKey]);

    const options = useMemo(
      () => getHoldingsFieldOptions(sceneSize.width),
      [sceneSize.width]
    );
    const dataKey = points
      .map(point => `${point.id}:${point.investedValue}:${point.pnl}`)
      .join("|");
    const items = useMemo(() => {
      if (labelState?.key !== labelKey) return [];
      return points.map(point => {
        const metrics = labelState.metrics[point.id];
        return {
          id: point.id,
          weight:
            visualsById.get(point.id)?.visuals.sizeRaw ?? point.investedValue,
          labelWidth: metrics?.width ?? maxLabelWidth,
          labelHeight: metrics?.height ?? 48,
        };
      });
    }, [points, visualsById, labelState, labelKey, maxLabelWidth]);
    const {
      result: layout,
      resultKey,
      pending,
      error,
    } = usePackedField(items, options, labelState?.key === labelKey, dataKey);
    const fitScale = useMemo(
      () =>
        layout ? fitFieldScale(layout, sceneSize.width, sceneSize.height) : 1,
      [layout, sceneSize]
    );
    const scale = isWorldFit ? fitScale : 1;
    const worldWidth = isWorldFit
      ? sceneSize.width
      : Math.max(sceneSize.width, layout?.width ?? 0);
    const worldHeight = isWorldFit
      ? sceneSize.height
      : Math.max(sceneSize.height, layout?.height ?? 0);
    const offsetX = layout
      ? isWorldFit
        ? (sceneSize.width - layout.width * scale) / 2
        : Math.max(0, (sceneSize.width - layout.width) / 2)
      : 0;
    const offsetY = layout
      ? isWorldFit
        ? (sceneSize.height - layout.height * scale) / 2
        : Math.max(0, (sceneSize.height - layout.height) / 2)
      : 0;
    const pointsById = useMemo(
      () => new Map(points.map(point => [point.id, point])),
      [points]
    );
    const catsById = useMemo(
      () => new Map(layout?.cats.map(cat => [cat.id, cat]) ?? []),
      [layout]
    );

    const scrollToCat = useCallback(
      (id: string) => {
        if (isWorldFit) {
          pendingCatRef.current = id;
          onWorldFitChange(false);
          return;
        }
        const cat = catsById.get(id);
        const scroller = scrollerRef.current;
        if (!cat || !scroller) return;
        const target = centerCatScroll(
          cat,
          scroller.clientWidth,
          scroller.clientHeight
        );
        scroller.scrollTo({
          left: clamp(
            target.left,
            0,
            Math.max(0, scroller.scrollWidth - scroller.clientWidth)
          ),
          top: clamp(
            target.top,
            0,
            Math.max(0, scroller.scrollHeight - scroller.clientHeight)
          ),
          behavior: reducedMotion ? "auto" : "smooth",
        });
      },
      [catsById, isWorldFit, onWorldFitChange, reducedMotion]
    );

    const start = useCallback(() => {
      if (!layout?.cats.length) return;
      const largest = [...layout.cats].sort((a, b) => b.size - a.size)[0];
      scrollToCat(largest.id);
    }, [layout, scrollToCat]);

    const toggleSeeAll = useCallback(
      () => onWorldFitChange(!isWorldFit),
      [isWorldFit, onWorldFitChange]
    );
    useImperativeHandle(
      ref,
      () => ({ start, focusCat: scrollToCat, toggleSeeAll }),
      [start, scrollToCat, toggleSeeAll]
    );

    useLayoutEffect(() => {
      const scroller = scrollerRef.current;
      if (!scroller) return;
      if (isWorldFit && !previousFitRef.current) {
        savedScrollRef.current = {
          left: scroller.scrollLeft,
          top: scroller.scrollTop,
        };
        scroller.scrollTo({ left: 0, top: 0, behavior: "auto" });
      } else if (!isWorldFit && previousFitRef.current) {
        scroller.scrollTo({
          left: savedScrollRef.current.left,
          top: savedScrollRef.current.top,
          behavior: reducedMotion ? "auto" : "smooth",
        });
      }
      previousFitRef.current = isWorldFit;
    }, [isWorldFit, reducedMotion]);

    useLayoutEffect(() => {
      if (isWorldFit || !pendingCatRef.current || !layout) return;
      const id = pendingCatRef.current;
      pendingCatRef.current = null;
      requestAnimationFrame(() => scrollToCat(id));
    }, [isWorldFit, layout, scrollToCat]);

    useLayoutEffect(() => {
      const scroller = scrollerRef.current;
      if (
        !scroller ||
        !layout?.cats.length ||
        resultKey !== dataKey ||
        isWorldFit ||
        openedDataRef.current === dataKey
      )
        return;
      const largest = [...layout.cats].sort((a, b) => b.size - a.size)[0];
      const target = centerCatScroll(
        largest,
        scroller.clientWidth,
        scroller.clientHeight
      );
      scroller.scrollTo({
        left: clamp(
          target.left,
          0,
          Math.max(0, scroller.scrollWidth - scroller.clientWidth)
        ),
        top: clamp(
          target.top,
          0,
          Math.max(0, scroller.scrollHeight - scroller.clientHeight)
        ),
        behavior: "auto",
      });
      openedDataRef.current = dataKey;
    }, [layout, resultKey, dataKey, isWorldFit]);

    const handlePointerDown = (event: ReactPointerEvent<HTMLElement>) => {
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      dragRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        scrollLeft: event.currentTarget.scrollLeft,
        scrollTop: event.currentTarget.scrollTop,
        moved: false,
      };
    };

    const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      const deltaX = event.clientX - drag.startX;
      const deltaY = event.clientY - drag.startY;
      if (!drag.moved) {
        if (Math.hypot(deltaX, deltaY) < 6) return;
        drag.moved = true;
        setDragging(true);
        event.currentTarget.setPointerCapture(event.pointerId);
      }
      event.preventDefault();
      event.currentTarget.scrollLeft = drag.scrollLeft - deltaX;
      event.currentTarget.scrollTop = drag.scrollTop - deltaY;
    };

    const endPointerDrag = (event: ReactPointerEvent<HTMLElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      if (drag.moved) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 0);
      }
      if (event.currentTarget.hasPointerCapture(event.pointerId))
        event.currentTarget.releasePointerCapture(event.pointerId);
      dragRef.current = null;
      setDragging(false);
    };

    const handleClickCapture = (event: ReactMouseEvent<HTMLElement>) => {
      if (!suppressClickRef.current) return;
      event.preventDefault();
      event.stopPropagation();
      suppressClickRef.current = false;
    };

    const selectedCat = selectedId ? catsById.get(selectedId) : undefined;
    const selectedPoint = selectedId ? pointsById.get(selectedId) : undefined;
    const selectedScreenX = selectedCat
      ? offsetX + selectedCat.x * scale - scrollPosition.left
      : 0;
    const selectedScreenY = selectedCat
      ? offsetY + selectedCat.y * scale - scrollPosition.top
      : 0;
    const selectedVisible = Boolean(
      selectedCat &&
        selectedScreenX + (selectedCat.size * scale) / 2 >= 0 &&
        selectedScreenX - (selectedCat.size * scale) / 2 <= sceneSize.width &&
        selectedScreenY + (selectedCat.size * scale) / 2 >= 0 &&
        selectedScreenY - (selectedCat.size * scale) / 2 <= sceneSize.height
    );
    const detailsOpen = Boolean(
      selectedPoint && selectedCat && selectedVisible && !isWorldFit
    );
    const phone = sceneSize.width < 640;
    const detailsWidth = Math.min(336, sceneSize.width - 28);
    const catHalf = ((selectedCat?.size ?? 0) * scale) / 2;
    const detailsOnRight =
      selectedScreenX + catHalf + 24 + detailsWidth <= sceneSize.width - 14;
    const detailsLeft = clamp(
      detailsOnRight
        ? selectedScreenX + catHalf + 24
        : selectedScreenX - catHalf - 24 - detailsWidth,
      14,
      Math.max(14, sceneSize.width - detailsWidth - 14)
    );
    const detailsTop = clamp(
      selectedScreenY - 110,
      96,
      Math.max(96, sceneSize.height - 430)
    );
    const overlayTheme = getPortfolioOverlayTheme(darkMode);

    useLayoutEffect(() => {
      if (
        detailsOpen &&
        (!previousDetailsOpenRef.current ||
          selectedId !== previousSelectedRef.current)
      ) {
        detailsHeadingRef.current?.focus({ preventScroll: true });
      }
      previousSelectedRef.current = selectedId;
      previousDetailsOpenRef.current = detailsOpen;
    }, [detailsOpen, selectedId]);

    useEffect(() => {
      if (
        selectedId &&
        !detailsOpen &&
        document.activeElement === detailsHeadingRef.current
      ) {
        scrollerRef.current?.focus({ preventScroll: true });
      }
    }, [detailsOpen, selectedId]);

    return (
      <>
        <div className="sr-only" role="status" aria-atomic="true">
          {!layout ? "Arranging kitties…" : (error ?? "")}
        </div>
        <section
          ref={scrollerRef}
          tabIndex={0}
          aria-label="Portfolio kitty field. Scroll in any direction."
          aria-busy={pending}
          data-kitty-viewport
          data-field-motion={frozen ? "resting" : "active"}
          data-layout-pending={pending}
          className={`kitty-scroll-viewport relative z-10 h-[100dvh] w-screen overflow-auto bg-white dark:bg-[#101617] ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
          onPointerDownCapture={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endPointerDrag}
          onPointerCancel={endPointerDrag}
          onClickCapture={handleClickCapture}
          onScroll={event => {
            setScrollPosition({
              left: event.currentTarget.scrollLeft,
              top: event.currentTarget.scrollTop,
            });
          }}
        >
          {!layout && (
            <div
              className={`fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-mono text-[12px] ${darkMode ? "text-stone-300" : "text-stone-600"}`}
            >
              Arranging kitties…
            </div>
          )}
          {layout && (
            <div
              className="kitty-world relative left-0 top-0"
              style={{
                width: worldWidth,
                height: worldHeight,
                transform: `translate(${offsetX}px, ${offsetY}px) scale(${scale})`,
              }}
            >
              {layout.cats.map(cat => {
                const point = pointsById.get(cat.id);
                if (!point) return null;
                const visuals = visualsById.get(cat.id)?.visuals ?? {
                  sizeNorm: 0.5,
                  colorNorm: 0,
                  impactNorm: 0,
                };
                const metrics = labelState?.metrics[cat.id];
                const searchMatch =
                  !searchTerm ||
                  point.company.toLocaleLowerCase().includes(searchTerm);
                const searchHidden = Boolean(searchTerm && !searchMatch);
                const muted =
                  (taxFilter === "highlight" && !point.taxSensitive) ||
                  searchHidden;
                const entry: VisiblePoint = {
                  point,
                  size: cat.size,
                  stroke: 2.4,
                  pigment: getKittyPigment(visuals.colorNorm, darkMode),
                  emphasis: getKittyEmphasis(visuals.impactNorm, point.pnl),
                  bobDuration: clamp(
                    3.6 - Math.min(1.75, Math.abs(point.pnlPercent) / 35),
                    1.7,
                    3.6
                  ),
                };
                return (
                  <div
                    key={cat.id}
                    aria-hidden={searchHidden || undefined}
                    className="kitty-position transition-opacity duration-300"
                    style={{
                      position: "absolute",
                      left: 0,
                      top: 0,
                      transform: `translate3d(${cat.box.left}px, ${cat.box.top}px, 0)`,
                    }}
                  >
                    <CatGlyph
                      {...entry}
                      visualLens={visualLens}
                      focused={selectedId === cat.id}
                      frozen={frozen}
                      searchHidden={searchHidden}
                      searchTerm={searchTerm}
                      searchMatch={searchMatch}
                      showBadges={showBadges}
                      showHalos={showHalos}
                      darkMode={darkMode}
                      costumes={
                        showCostumes ? (costumesById.get(cat.id) ?? []) : []
                      }
                      marketProfile={marketProfile}
                      detailsId={
                        detailsOpen && selectedId === cat.id
                          ? "holding-details"
                          : undefined
                      }
                      detailsCapability
                      muted={muted}
                      tabIndexOverride={
                        searchTerm ? (cat.id === activeMatchId ? 0 : -1) : 0
                      }
                      layout={{
                        box: cat.box,
                        catX: cat.x,
                        catY: cat.y,
                        labelLines: metrics?.lines ?? [point.company],
                        labelWidth: metrics?.width ?? maxLabelWidth,
                        returnText:
                          metrics?.returnText ??
                          formatKittyReturn(point, marketProfile),
                        dayMoveText:
                          metrics?.dayMoveText ?? formatKittyDayMove(point),
                        showLabel: !isWorldFit || scale >= 0.85,
                      }}
                      onHover={() => undefined}
                      onLeave={() => undefined}
                      onClick={() => {
                        if (isWorldFit) {
                          scrollToCat(cat.id);
                          return;
                        }
                        setScrollPosition({
                          left: scrollerRef.current?.scrollLeft ?? 0,
                          top: scrollerRef.current?.scrollTop ?? 0,
                        });
                        onSelect(cat.id);
                      }}
                    />
                  </div>
                );
              })}
            </div>
          )}
          <AnimatePresence>
            {detailsOpen && selectedPoint && selectedCat && (
              <motion.section
                id="holding-details"
                aria-labelledby="holding-details-title"
                initial={
                  reducedMotion ? false : { opacity: 0, y: 12, scale: 0.98 }
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: 10, scale: 0.98 }
                }
                transition={{
                  duration: reducedMotion ? 0 : 0.22,
                  ease: [0.23, 1, 0.32, 1],
                }}
                className={`fixed z-40 overflow-hidden rounded-2xl border backdrop-blur ${overlayTheme.panel}`}
                style={
                  phone
                    ? {
                        left: 14,
                        right: 14,
                        bottom: "calc(92px + env(safe-area-inset-bottom))",
                        maxHeight: "min(60dvh, 520px)",
                      }
                    : {
                        left: detailsLeft,
                        top: detailsTop,
                        width: detailsWidth,
                        maxHeight: `calc(100dvh - ${detailsTop + 96}px)`,
                      }
                }
              >
                <div
                  className={`flex items-start justify-between border-b px-5 py-4 ${overlayTheme.divider}`}
                >
                  <div>
                    <h2
                      ref={detailsHeadingRef}
                      id="holding-details-title"
                      tabIndex={-1}
                      className={`font-serif text-[19px] leading-5 ${overlayTheme.title}`}
                    >
                      {selectedPoint.company}
                    </h2>
                    <p
                      className={`mt-1 font-mono text-[12px] uppercase tracking-[.12em] ${darkMode ? "text-stone-400" : "text-stone-500"}`}
                    >
                      {selectedPoint.lots.length === 1
                        ? "Transaction lot"
                        : `${selectedPoint.lots.length} transaction lots`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onCloseDetails}
                    aria-label="Close details"
                    className={`min-h-11 min-w-11 rounded-full p-1 transition active:scale-95 ${overlayTheme.closeButton}`}
                  >
                    <X aria-hidden="true" size={16} />
                  </button>
                </div>
                <div
                  className={`grid grid-cols-2 gap-x-5 border-b px-5 py-3 ${overlayTheme.divider}`}
                >
                  <MetricRow
                    label="Quantity"
                    value={formatMarketNumber(selectedPoint.qty, marketProfile)}
                    theme={overlayTheme}
                  />
                  <MetricRow
                    label="Avg. buy"
                    value={formatPrice(selectedPoint.avgPrice, marketProfile)}
                    theme={overlayTheme}
                  />
                  <MetricRow
                    label="Current"
                    value={formatPrice(
                      selectedPoint.currentPrice,
                      marketProfile
                    )}
                    theme={overlayTheme}
                  />
                  <MetricRow
                    label="Unrealized P&L"
                    value={`${selectedPoint.pnl > 0 ? "+" : ""}${formatCurrency(selectedPoint.pnl, marketProfile)}`}
                    theme={overlayTheme}
                  />
                </div>
                <div className="max-h-48 overflow-y-auto px-5 py-3">
                  <p
                    className={`mb-2 font-mono text-[12px] uppercase tracking-[.12em] ${overlayTheme.muted}`}
                  >
                    Lot breakdown
                  </p>
                  {selectedPoint.lots.map(lot => {
                    const lotPnl =
                      lot.buy_qty * (lot.current_price - lot.avg_price);
                    const days = ageInDays(lot.buy_date);
                    const completedYears = Math.floor((days ?? 0) / 365);
                    return (
                      <div
                        key={lot.id}
                        className={`grid grid-cols-[1fr_auto] gap-2 border-t py-2 first:border-t-0 ${overlayTheme.divider}`}
                      >
                        <div>
                          <p
                            className={`font-mono text-[12px] ${overlayTheme.lotText}`}
                          >
                            {lot.buy_qty} ×{" "}
                            {formatPrice(lot.avg_price, marketProfile)}
                          </p>
                          <p
                            className={`font-mono text-[12px] ${overlayTheme.muted}`}
                          >
                            {lot.buy_date
                              ? formatMarketDate(lot.buy_date, marketProfile)
                              : "Date unavailable"}
                            {days ? ` · ${days}d` : ""}
                            {completedYears
                              ? ` · ${completedYears}y complete`
                              : ""}
                          </p>
                        </div>
                        <span
                          className={`self-center whitespace-nowrap font-mono text-[12px] ${lotPnl > 0 ? overlayTheme.profit : lotPnl < 0 ? overlayTheme.loss : overlayTheme.muted}`}
                        >
                          {lotPnl > 0 ? "+" : ""}
                          {formatCurrency(lotPnl, marketProfile)}
                        </span>
                      </div>
                    );
                  })}
                </div>
                {selectedPoint.taxSensitive && (
                  <div
                    className={`flex items-center gap-2 border-t px-5 py-3 font-mono text-[12px] ${overlayTheme.taxNotice}`}
                  >
                    <Sparkles aria-hidden="true" size={13} />{" "}
                    {marketProfile.taxReviewAgeDays !== null
                      ? `Loss lot near/over the ${marketProfile.taxReviewAgeDays}-day review threshold.`
                      : "Loss lot flagged for review."}
                  </div>
                )}
              </motion.section>
            )}
          </AnimatePresence>
        </section>
      </>
    );
  }
);

export default HoldingsField;
