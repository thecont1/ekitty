import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FocusEventHandler,
  type ReactNode,
  type RefObject,
  type PointerEvent as ReactPointerEvent,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Sparkles, X } from "lucide-react";
import { CatGlyph, type VisiblePoint } from "@/components/CatGlyph";
import { usePackedField, usePackedTimeline } from "@/hooks/usePackedField";
import { useFieldChoreography } from "@/hooks/useFieldChoreography";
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
  getTimelineFieldOptions,
  type PackedCat,
  type TimelineItem,
  type TimelineResult,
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
import { timelineMonthFromDate } from "@/lib/timelineMonth";
import {
  renderPortfolioPicture,
  type PortfolioPictureInput,
} from "@/lib/exportPortfolioPicture";
import {
  matchesGuidedQuestion,
  type GuidedQuestionId,
} from "@/lib/portfolioOpening";
import {
  formatMarketDate,
  formatMarketNumber,
  type MarketProfile,
} from "@shared/marketProfiles";

const OPENING_ENTRANCE_KEY = "ekitty-opening-entrance-v1";

export type PortfolioFieldHandle = {
  start: () => void;
  focusCat: (id: string) => void;
  toggleSeeAll: () => void;
  restoreSeeAll: (fit: boolean) => void;
  clearCompanyFocus: () => void;
  exportPicture: (options: PortfolioPictureInput) => Promise<Blob>;
};

type PortfolioFieldProps = {
  mode: "holdings" | "transactions";
  points: PortfolioPoint[];
  visualsById: Map<string, DerivedHolding>;
  costumesById: Map<string, CostumeId[]>;
  visualLens: VisualLens;
  marketProfile: MarketProfile;
  darkMode: boolean;
  showBadges: boolean;
  showHalos: boolean;
  showCostumes: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onCloseDetails: () => void;
  focusedCompany: string | null;
  onToggleCompany: (company: string) => void;
  onClearCompany: () => void;
  searchTerm: string;
  activeMatchId?: string;
  guidedQuestion: GuidedQuestionId | null;
  activeCostumes: CostumeId[];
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

function rectsOverlap(
  left: { left: number; top: number; right: number; bottom: number },
  right: { left: number; top: number; right: number; bottom: number }
) {
  return (
    left.left < right.right &&
    left.right > right.left &&
    left.top < right.bottom &&
    left.bottom > right.top
  );
}

function timelineMonthParts(
  month: number | null,
  marketProfile: MarketProfile
) {
  if (month === null) return { month: "No", year: "date" };
  const date = new Date(Math.floor(month / 12), month % 12, 1);
  return {
    month: new Intl.DateTimeFormat(marketProfile.locale, {
      month: "short",
    }).format(date),
    year: String(date.getFullYear()),
  };
}

function timelineMonthLabel(
  month: number | null,
  marketProfile: MarketProfile
) {
  if (month === null) return "No date";
  const date = new Date(Math.floor(month / 12), month % 12, 1);
  return new Intl.DateTimeFormat(marketProfile.locale, {
    month: "short",
    year: "numeric",
  }).format(date);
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

type PortfolioDetailsContentProps = {
  point: PortfolioPoint;
  marketProfile: MarketProfile;
  darkMode: boolean;
  detailsId: string;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onClose: () => void;
  stickyHeader?: boolean;
};

function PortfolioDetailsContent({
  point,
  marketProfile,
  darkMode,
  detailsId,
  headingRef,
  onClose,
  stickyHeader = false,
}: PortfolioDetailsContentProps) {
  const overlayTheme = getPortfolioOverlayTheme(darkMode);
  return (
    <>
      <div
        className={`relative flex items-start border-b px-5 py-4 pr-14 ${overlayTheme.divider} ${stickyHeader ? `sticky top-0 z-10 ${darkMode ? "bg-[#142022]" : "bg-white"}` : ""}`}
      >
        <div className="min-w-0">
          <h2
            ref={headingRef}
            id={`${detailsId}-title`}
            tabIndex={-1}
            className={`font-serif text-[19px] leading-5 outline-none ${overlayTheme.title}`}
          >
            {point.company}
          </h2>
          <p
            className={`mt-1 font-mono text-[12px] uppercase tracking-[.12em] ${darkMode ? "text-stone-300" : "text-stone-700"}`}
          >
            {point.lots.length === 1
              ? "Transaction lot"
              : `${point.lots.length} transaction lots`}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details"
          className={`absolute right-2 top-2 grid min-h-11 min-w-11 place-items-center rounded-full p-1 transition active:scale-95 ${overlayTheme.closeButton}`}
        >
          <X aria-hidden="true" size={16} />
        </button>
      </div>
      <div
        className={`grid grid-cols-1 gap-x-5 border-b px-5 py-3 ${overlayTheme.divider}`}
      >
        <MetricRow
          label="Quantity"
          value={formatMarketNumber(point.qty, marketProfile)}
          theme={overlayTheme}
        />
        <MetricRow
          label="Avg. buy"
          value={formatPrice(point.avgPrice, marketProfile)}
          theme={overlayTheme}
        />
        <MetricRow
          label="Current"
          value={formatPrice(point.currentPrice, marketProfile)}
          theme={overlayTheme}
        />
        <MetricRow
          label="Unrealized P&L"
          value={`${point.pnl > 0 ? "+" : ""}${formatCurrency(point.pnl, marketProfile)}`}
          theme={overlayTheme}
        />
      </div>
      <section
        tabIndex={0}
        aria-labelledby={`${detailsId}-lots-title`}
        className="max-h-48 overflow-y-auto px-5 py-3"
      >
        <h3
          id={`${detailsId}-lots-title`}
          className={`mb-2 font-mono text-[12px] uppercase tracking-[.12em] ${overlayTheme.muted}`}
        >
          Lot breakdown
        </h3>
        {point.lots.map(lot => {
          const lotPnl = lot.buy_qty * (lot.current_price - lot.avg_price);
          const lotPurchaseValue = lot.buy_qty * lot.avg_price;
          const days = ageInDays(lot.buy_date);
          const completedYears = Math.floor((days ?? 0) / 365);
          return (
            <div
              key={lot.id}
              className={`grid grid-cols-[1fr_auto] gap-2 border-t py-2 first:border-t-0 ${overlayTheme.divider}`}
            >
              <div>
                <p className={`font-mono text-[12px] ${overlayTheme.lotText}`}>
                  {formatMarketNumber(lot.buy_qty, marketProfile)} ×{" "}
                  {formatPrice(lot.avg_price, marketProfile)} ={" "}
                  {formatCurrency(lotPurchaseValue, marketProfile)}
                </p>
                <p className={`font-mono text-[12px] ${overlayTheme.muted}`}>
                  {lot.buy_date
                    ? formatMarketDate(lot.buy_date, marketProfile)
                    : "Date unavailable"}
                  {days ? ` · ${days}d` : ""}
                  {completedYears ? ` · ${completedYears}y complete` : ""}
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
      </section>
      {point.taxSensitive && (
        <div
          className={`flex items-center gap-2 border-t px-5 py-3 font-mono text-[12px] ${overlayTheme.taxNotice}`}
        >
          <Sparkles aria-hidden="true" size={13} />{" "}
          {marketProfile.taxReviewAgeDays !== null
            ? `Loss lot near/over the ${marketProfile.taxReviewAgeDays}-day review threshold.`
            : "Loss lot flagged for review."}
        </div>
      )}
    </>
  );
}

function PhoneDetailsDialog({
  id,
  open,
  onClose,
  labelledBy,
  headingRef,
  bottomOffset,
  panelClass,
  handleClass,
  children,
  onFocusCapture,
  onBlurCapture,
}: {
  id: string;
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  headingRef: RefObject<HTMLHeadingElement | null>;
  bottomOffset: number;
  panelClass: string;
  handleClass: string;
  children: ReactNode;
  onFocusCapture: () => void;
  onBlurCapture: FocusEventHandler<HTMLDialogElement>;
}) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      requestAnimationFrame(() =>
        headingRef.current?.focus({ preventScroll: true })
      );
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [headingRef, open]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const maxHeight = `calc(100dvh - ${bottomOffset + 24}px - env(safe-area-inset-bottom))`;

  return (
    <dialog
      id={id}
      ref={dialogRef}
      {...({ closedby: "any" } as { closedby: "any" })}
      data-details-placement="sheet"
      aria-labelledby={labelledBy}
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
      onClick={event => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={event => {
        if (event.key !== "Tab") return;
        const focusable = Array.from(
          event.currentTarget.querySelectorAll<HTMLElement>(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
          )
        ).filter(
          element =>
            !element.hasAttribute("disabled") &&
            element.getAttribute("aria-hidden") !== "true"
        );
        const first = headingRef.current ?? focusable[0];
        const last = focusable.at(-1);
        if (!first || !last) return;
        if (
          event.shiftKey &&
          (document.activeElement === first ||
            document.activeElement === focusable[0])
        ) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }}
      onFocusCapture={onFocusCapture}
      onBlurCapture={onBlurCapture}
      className="portfolio-details-dialog fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none overflow-hidden border-0 bg-transparent p-0 text-inherit"
      style={{
        bottom: `calc(${bottomOffset}px + env(safe-area-inset-bottom))`,
        maxHeight,
      }}
    >
      <div
        className={`flex max-h-full min-h-0 flex-col overflow-hidden rounded-t-2xl border backdrop-blur ${panelClass}`}
        style={{ maxHeight }}
      >
        <div
          aria-hidden="true"
          className={`mx-auto mt-2 h-1 w-10 shrink-0 rounded-full ${handleClass}`}
        />
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </div>
    </dialog>
  );
}

const PortfolioField = forwardRef<PortfolioFieldHandle, PortfolioFieldProps>(
  function PortfolioField(
    {
      mode,
      points,
      visualsById,
      costumesById,
      visualLens,
      marketProfile,
      darkMode,
      showBadges,
      showHalos,
      showCostumes,
      selectedId,
      onSelect,
      onCloseDetails,
      focusedCompany,
      onToggleCompany,
      onClearCompany,
      searchTerm,
      activeMatchId,
      guidedQuestion,
      activeCostumes,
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
    const [visibleCatIds, setVisibleCatIds] = useState<Set<string>>(
      () => new Set()
    );
    const [pageVisible, setPageVisible] = useState(
      () => document.visibilityState !== "hidden"
    );
    const [labelState, setLabelState] = useState<{
      key: string;
      metrics: Record<string, KittyLabelMeasurement>;
    } | null>(null);
    const [scrollPosition, setScrollPosition] = useState({ left: 0, top: 0 });
    const [dragging, setDragging] = useState(false);
    const [headerBottom, setHeaderBottom] = useState(104);
    const [monthStatus, setMonthStatus] = useState("");
    const [companyPurchaseId, setCompanyPurchaseId] = useState<string | null>(
      null
    );
    const [keepPhoneDetailsOpen, setKeepPhoneDetailsOpen] = useState(false);
    const [previewPointId, setPreviewPointId] = useState<string | null>(null);
    const [previewAnnouncement, setPreviewAnnouncement] = useState("");
    const scrollerRef = useRef<HTMLElement | null>(null);
    const scrollFrameRef = useRef<number | null>(null);
    const worldRef = useRef<HTMLDivElement | null>(null);
    const zeroLineRef = useRef<HTMLDivElement | null>(null);
    const pinnedRowRef = useRef<HTMLDivElement | null>(null);
    const dragRef = useRef<DragState | null>(null);
    const suppressClickRef = useRef(false);
    const savedScrollRef = useRef<
      Record<string, { left: number; top: number }>
    >({});
    const centerOnZoomInRef = useRef(false);
    const previousFitRef = useRef(false);
    const pendingCatRef = useRef<string | null>(null);
    const openedDataRef = useRef<string | null>(null);
    const entrancePlayedRef = useRef(false);
    const detailsHeadingRef = useRef<HTMLHeadingElement | null>(null);
    const detailsPanelRef = useRef<HTMLElement | null>(null);
    const detailsContainedFocusRef = useRef(false);
    const detailsOpenRef = useRef(false);
    const previewHideTimerRef = useRef<number | null>(null);
    const suppressPreviewRevealRef = useRef(false);
    const previousSelectedRef = useRef<string | null>(null);
    const pendingDetailsFocusRef = useRef(false);
    const hasScrolledRef = useRef(false);
    const announcedMonthRef = useRef<string | null>(null);
    const companyFocusTimerRef = useRef<number | null>(null);

    useEffect(() => {
      const update = () =>
        setSceneSize({ width: window.innerWidth, height: window.innerHeight });
      update();
      window.addEventListener("resize", update);
      return () => window.removeEventListener("resize", update);
    }, []);

    useEffect(() => {
      const update = () =>
        setPageVisible(document.visibilityState !== "hidden");
      update();
      document.addEventListener("visibilitychange", update);
      return () => document.removeEventListener("visibilitychange", update);
    }, []);

    useEffect(
      () => () => {
        if (scrollFrameRef.current !== null)
          cancelAnimationFrame(scrollFrameRef.current);
      },
      []
    );

    useEffect(() => {
      const header = document.getElementById("ekitty-header");
      if (!header) return;
      const measure = () =>
        setHeaderBottom(Math.ceil(header.getBoundingClientRect().bottom));
      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(header);
      window.addEventListener("resize", measure);
      return () => {
        observer.disconnect();
        window.removeEventListener("resize", measure);
      };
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

    const holdingOptions = useMemo(
      () => getHoldingsFieldOptions(sceneSize.width),
      [sceneSize.width]
    );
    const timelineOptions = useMemo(() => {
      const dated = points
        .map(point => timelineMonthFromDate(point.oldestDate))
        .filter((month): month is number => month !== null);
      return {
        ...getTimelineFieldOptions(sceneSize.width),
        firstMonth: dated.length ? Math.min(...dated) : 0,
        lastMonth: dated.length ? Math.max(...dated) : -1,
      };
    }, [points, sceneSize.width]);
    const holdingDataKey = points
      .map(point => `${point.id}:${point.investedValue}:${point.pnl}`)
      .join("|");
    const timelineDataKey = points
      .map(
        point =>
          `${point.id}:${point.investedValue}:${point.pnl}:${timelineMonthFromDate(point.oldestDate) ?? "none"}`
      )
      .join("|");
    const holdingItems = useMemo(() => {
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
    const timelineItems = useMemo<TimelineItem[]>(() => {
      if (labelState?.key !== labelKey) return [];
      return points.map(point => {
        const metrics = labelState.metrics[point.id];
        return {
          id: point.id,
          weight:
            visualsById.get(point.id)?.visuals.sizeRaw ?? point.investedValue,
          labelWidth: metrics?.width ?? maxLabelWidth,
          labelHeight: metrics?.height ?? 48,
          month: timelineMonthFromDate(point.oldestDate),
          pnl: point.pnl,
        };
      });
    }, [points, visualsById, labelState, labelKey, maxLabelWidth]);
    const labelsReady = labelState?.key === labelKey;
    const holdingPack = usePackedField(
      holdingItems,
      holdingOptions,
      mode === "holdings" && labelsReady,
      holdingDataKey
    );
    const timelinePack = usePackedTimeline(
      timelineItems,
      timelineOptions,
      mode === "transactions" && labelsReady,
      timelineDataKey
    );
    const layout =
      mode === "holdings" ? holdingPack.result : timelinePack.result;
    const resultKey =
      mode === "holdings" ? holdingPack.resultKey : timelinePack.resultKey;
    const pending =
      mode === "holdings" ? holdingPack.pending : timelinePack.pending;
    const error = mode === "holdings" ? holdingPack.error : timelinePack.error;
    const activeDataKey =
      mode === "holdings" ? holdingDataKey : timelineDataKey;
    const awaitingLayout = Boolean(
      pending || !layout || !labelsReady || resultKey !== activeDataKey
    );
    const timelineLayout =
      mode === "transactions" ? (layout as TimelineResult | null) : null;
    useLayoutEffect(() => {
      const root = scrollerRef.current;
      if (!root) return;
      const elements = Array.from(
        root.querySelectorAll<HTMLElement>("[data-point-id]")
      );
      if (!elements.length) {
        setVisibleCatIds(new Set());
        return;
      }
      if (!("IntersectionObserver" in window)) {
        setVisibleCatIds(
          new Set(
            elements
              .map(element => element.dataset.pointId)
              .filter((id): id is string => Boolean(id))
          )
        );
        return;
      }
      const observer = new IntersectionObserver(
        entries => {
          setVisibleCatIds(current => {
            const next = new Set(current);
            entries.forEach(entry => {
              const id = (entry.target as HTMLElement).dataset.pointId;
              if (!id) return;
              if (entry.isIntersecting) next.add(id);
              else next.delete(id);
            });
            return next;
          });
        },
        { root, threshold: 0 }
      );
      elements.forEach(element => observer.observe(element));
      return () => observer.disconnect();
    }, [layout, mode]);
    const fitScale = useMemo(() => {
      if (!layout) return 1;
      return fitFieldScale(
        layout,
        sceneSize.width,
        sceneSize.height,
        24,
        mode === "holdings" ? 45 : 0
      );
    }, [layout, mode, sceneSize]);
    const scale = isWorldFit ? fitScale : 1;
    const worldWidth = isWorldFit
      ? (layout?.width ?? sceneSize.width) * scale
      : Math.max(sceneSize.width, layout?.width ?? 0);
    const worldHeight = isWorldFit
      ? (layout?.height ?? sceneSize.height) * scale
      : Math.max(sceneSize.height, layout?.height ?? 0);
    const offsetX = layout
      ? isWorldFit
        ? Math.max(0, (sceneSize.width - worldWidth) / 2)
        : Math.max(0, (sceneSize.width - layout.width) / 2)
      : 0;
    const offsetY = layout
      ? isWorldFit
        ? Math.max(0, (sceneSize.height - worldHeight) / 2)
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
    const motionOrder = useMemo(() => {
      const cats = [...(layout?.cats ?? [])];
      cats.sort(
        (left, right) =>
          right.size - left.size || left.id.localeCompare(right.id)
      );
      return new Map(cats.map((cat, index) => [cat.id, index]));
    }, [layout]);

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

    const handleCatClick = useCallback(
      (id: string) => {
        const point = pointsById.get(id);
        if (!point) return;
        if (isWorldFit) {
          if (previewHideTimerRef.current !== null) {
            window.clearTimeout(previewHideTimerRef.current);
            previewHideTimerRef.current = null;
          }
          setPreviewPointId(null);
          scrollToCat(id);
          return;
        }
        if (detailsOpenRef.current && selectedId === id) {
          onCloseDetails();
          return;
        }
        setScrollPosition({
          left: scrollerRef.current?.scrollLeft ?? 0,
          top: scrollerRef.current?.scrollTop ?? 0,
        });
        if (mode === "transactions") {
          setCompanyPurchaseId(id);
          if (selectedId === id) {
            if (focusedCompany === point.company)
              onToggleCompany(point.company);
          } else if (focusedCompany !== point.company) {
            onToggleCompany(point.company);
          }
        }
        onSelect(id);
      },
      [
        focusedCompany,
        isWorldFit,
        mode,
        onCloseDetails,
        onSelect,
        onToggleCompany,
        pointsById,
        scrollToCat,
        selectedId,
      ]
    );

    const revealFocusedCat = useCallback(
      (id: string) => {
        const button = document.querySelector<HTMLButtonElement>(
          `[data-point-id="${CSS.escape(id)}"]`
        );
        const scroller = scrollerRef.current;
        if (!button || !scroller) return;
        const adjust = () => {
          if (document.activeElement !== button) return;
          const buttonRect = button.getBoundingClientRect();
          const artRect = button
            .querySelector<HTMLElement>("[data-kitty-art]")
            ?.getBoundingClientRect();
          const rect = {
            left: Math.min(buttonRect.left, artRect?.left ?? buttonRect.left),
            top: Math.min(buttonRect.top, artRect?.top ?? buttonRect.top),
            right: Math.max(
              buttonRect.right,
              artRect?.right ?? buttonRect.right
            ),
            bottom: Math.max(
              buttonRect.bottom,
              artRect?.bottom ?? buttonRect.bottom
            ),
            width: 0,
            height: 0,
          };
          rect.width = rect.right - rect.left;
          rect.height = rect.bottom - rect.top;
          const bottomControls = window.innerWidth <= 661;
          const topBoundary = bottomControls
            ? headerBottom +
              (scroller.dataset.monthRowPinned === "true" ? 64 : 12)
            : 12;
          const bottomBoundary =
            window.innerHeight - (bottomControls ? 92 : 12);
          const header = document.getElementById("ekitty-header");
          const headerRect = header?.getBoundingClientRect();
          const search = document.querySelector<HTMLElement>("search");
          const searchRect =
            search && search.getClientRects().length > 0
              ? search.getBoundingClientRect()
              : null;
          const bungles = document.querySelector<HTMLElement>(".mr-bungles");
          const bunglesRect = bungles?.getBoundingClientRect();
          const obstacles = [headerRect, searchRect, bunglesRect].filter(
            (candidate): candidate is DOMRect => Boolean(candidate)
          );
          const maxLeft = Math.max(
            0,
            scroller.scrollWidth - scroller.clientWidth
          );
          const maxTop = Math.max(
            0,
            scroller.scrollHeight - scroller.clientHeight
          );
          const xCandidates = [
            0,
            12 - rect.left,
            window.innerWidth - 12 - rect.right,
          ];
          const yCandidates = [
            0,
            topBoundary - rect.top,
            bottomBoundary - rect.bottom,
          ];
          if (headerRect) {
            xCandidates.push(headerRect.left - 12 - rect.right);
            xCandidates.push(headerRect.right + 12 - rect.left);
            yCandidates.push(
              headerRect.top - 12 - rect.bottom,
              headerRect.bottom + 12 - rect.top
            );
          }
          if (bunglesRect) {
            xCandidates.push(bunglesRect.left - 12 - rect.right);
            xCandidates.push(bunglesRect.right + 12 - rect.left);
            yCandidates.push(
              bunglesRect.top - 12 - rect.bottom,
              bunglesRect.bottom + 12 - rect.top
            );
          }
          if (searchRect) {
            xCandidates.push(searchRect.left - 12 - rect.right);
            xCandidates.push(searchRect.right + 12 - rect.left);
            yCandidates.push(
              searchRect.top - 12 - rect.bottom,
              searchRect.bottom + 12 - rect.top
            );
          }
          let best = { dx: 0, dy: 0, score: Number.POSITIVE_INFINITY };
          xCandidates.forEach(candidateX => {
            yCandidates.forEach(candidateY => {
              const dx =
                clamp(scroller.scrollLeft - candidateX, 0, maxLeft) -
                scroller.scrollLeft;
              const dy =
                clamp(scroller.scrollTop - candidateY, 0, maxTop) -
                scroller.scrollTop;
              const left = rect.left - dx;
              const right = rect.right - dx;
              const top = rect.top - dy;
              const bottom = rect.bottom - dy;
              let score = Math.abs(dx) + Math.abs(dy) * 0.01;
              score +=
                (Math.max(0, 12 - left) +
                  Math.max(0, right - (window.innerWidth - 12)) +
                  Math.max(0, topBoundary - top) +
                  Math.max(0, bottom - bottomBoundary)) *
                100;
              obstacles.forEach(obstacle => {
                const overlapWidth = Math.max(
                  0,
                  Math.min(right, obstacle.right) -
                    Math.max(left, obstacle.left)
                );
                const overlapHeight = Math.max(
                  0,
                  Math.min(bottom, obstacle.bottom) -
                    Math.max(top, obstacle.top)
                );
                score += overlapWidth * overlapHeight * 10;
              });
              if (score < best.score) best = { dx, dy, score };
            });
          });
          const { dx, dy } = best;
          if (dx || dy) {
            scroller.scrollBy({ left: dx, top: dy, behavior: "auto" });
          }
        };
        const repeatedAdjustTimers = [100, 300, 600].map(delay =>
          window.setTimeout(adjust, delay)
        );
        const repeatAdjust = window.setInterval(adjust, 50);
        window.setTimeout(() => window.clearInterval(repeatAdjust), 800);
        let settleTimer: number | null = null;
        const cleanup = () => {
          scroller.removeEventListener("scrollend", scheduleSettle);
          if (settleTimer !== null) window.clearTimeout(settleTimer);
          window.clearTimeout(fallbackTimer);
          repeatedAdjustTimers.forEach(timer => window.clearTimeout(timer));
        };
        const settle = () => {
          cleanup();
          requestAnimationFrame(adjust);
        };
        const scheduleSettle = () => {
          if (settleTimer !== null) window.clearTimeout(settleTimer);
          settleTimer = window.setTimeout(settle, 60);
        };
        const fallbackTimer = window.setTimeout(settle, 400);
        scroller.addEventListener("scrollend", scheduleSettle);
      },
      [headerBottom]
    );

    const scrollToOpening = useCallback(
      (behavior: ScrollBehavior = "auto") => {
        const scroller = scrollerRef.current;
        if (!scroller || !layout) return;
        const compactHeader = window.innerWidth < 768;
        const bottomControls = window.innerWidth <= 661;
        const topBoundary = compactHeader ? headerBottom + 12 : 12;
        const bottomBoundary = window.innerHeight - (bottomControls ? 92 : 12);
        const safeCenterY = (topBoundary + bottomBoundary) / 2;
        if (mode === "holdings") {
          const largest = [...layout.cats].sort((a, b) => b.size - a.size)[0];
          if (!largest) return;
          const boxHeight = largest.box.bottom - largest.box.top;
          const safeHeight = Math.max(1, bottomBoundary - topBoundary);
          const targetY =
            boxHeight <= safeHeight
              ? largest.box.top - (topBoundary + (safeHeight - boxHeight) / 2)
              : largest.box.top - topBoundary;
          const target = {
            left: Math.max(0, largest.x - scroller.clientWidth / 2),
            top: Math.max(0, targetY),
          };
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
            behavior,
          });
          return;
        }
        if (!timelineLayout) return;
        const latestMonth =
          [...timelineLayout.months]
            .reverse()
            .find(month => month.month !== null) ??
          timelineLayout.months.at(-1);
        if (!latestMonth) return;
        scroller.scrollTo({
          left: clamp(
            latestMonth.left + latestMonth.width - scroller.clientWidth + 24,
            0,
            Math.max(0, scroller.scrollWidth - scroller.clientWidth)
          ),
          top: clamp(
            timelineLayout.zeroY - safeCenterY,
            0,
            Math.max(0, scroller.scrollHeight - scroller.clientHeight)
          ),
          behavior,
        });
      },
      [headerBottom, layout, mode, timelineLayout]
    );

    const start = useCallback(() => {
      scrollToOpening(reducedMotion ? "auto" : "smooth");
    }, [reducedMotion, scrollToOpening]);

    const toggleSeeAll = useCallback(() => {
      centerOnZoomInRef.current = isWorldFit;
      onWorldFitChange(!isWorldFit);
    }, [isWorldFit, onWorldFitChange]);
    const restoreSeeAll = useCallback(
      (fit: boolean) => {
        onWorldFitChange(fit);
        if (fit || isWorldFit) return;
        const scroller = scrollerRef.current;
        if (!scroller) return;
        const saved = savedScrollRef.current[activeDataKey] ?? {
          left: 0,
          top: 0,
        };
        scroller.scrollTo({
          left: saved.left,
          top: saved.top,
          behavior: reducedMotion ? "auto" : "smooth",
        });
      },
      [activeDataKey, isWorldFit, onWorldFitChange, reducedMotion]
    );
    const exportPicture = useCallback(
      async (options: PortfolioPictureInput) => {
        const root = scrollerRef.current;
        if (!root || !layout || awaitingLayout)
          throw new Error("The field is not ready to export yet.");
        return renderPortfolioPicture(root, layout, pointsById, {
          ...options,
          darkMode,
          marketProfile,
          showHalos,
          visualsById,
        });
      },
      [
        awaitingLayout,
        darkMode,
        layout,
        marketProfile,
        pointsById,
        showHalos,
        visualsById,
      ]
    );
    useImperativeHandle(
      ref,
      () => ({
        start,
        focusCat: scrollToCat,
        toggleSeeAll,
        restoreSeeAll,
        clearCompanyFocus: onClearCompany,
        exportPicture,
      }),
      [
        start,
        scrollToCat,
        toggleSeeAll,
        restoreSeeAll,
        onClearCompany,
        exportPicture,
      ]
    );

    useLayoutEffect(() => {
      const scroller = scrollerRef.current;
      if (!scroller) return;
      if (isWorldFit && !previousFitRef.current) {
        savedScrollRef.current[activeDataKey] = {
          left: scroller.scrollLeft,
          top: scroller.scrollTop,
        };
        scroller.scrollTo({ left: 0, top: 0, behavior: "auto" });
      } else if (!isWorldFit && previousFitRef.current) {
        const target = centerOnZoomInRef.current
          ? {
              left: Math.max(
                0,
                (scroller.scrollWidth - scroller.clientWidth) / 2
              ),
              top: Math.max(
                0,
                (scroller.scrollHeight - scroller.clientHeight) / 2
              ),
            }
          : (savedScrollRef.current[activeDataKey] ?? {
              left: 0,
              top: 0,
            });
        scroller.scrollTo({
          left: target.left,
          top: target.top,
          behavior: reducedMotion ? "auto" : "smooth",
        });
      }
      centerOnZoomInRef.current = false;
      previousFitRef.current = isWorldFit;
    }, [activeDataKey, isWorldFit, reducedMotion]);

    useLayoutEffect(() => {
      if (isWorldFit || !pendingCatRef.current || !layout) return;
      const id = pendingCatRef.current;
      pendingCatRef.current = null;
      requestAnimationFrame(() => scrollToCat(id));
    }, [isWorldFit, layout, scrollToCat]);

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
    const phone = sceneSize.width < 768;
    const detailsOpen = Boolean(
      selectedPoint &&
        selectedCat &&
        !isWorldFit &&
        (selectedVisible || (phone && keepPhoneDetailsOpen))
    );
    const previewPoint = previewPointId
      ? pointsById.get(previewPointId)
      : undefined;
    const previewCat = previewPointId
      ? catsById.get(previewPointId)
      : undefined;
    const previewOpen = Boolean(
      isWorldFit && !phone && previewPoint && previewCat
    );
    const detailPoint = detailsOpen ? selectedPoint : previewPoint;
    const detailCat = detailsOpen ? selectedCat : previewCat;
    const detailOpen = detailsOpen || previewOpen;
    const detailPointId = detailsOpen ? selectedId : previewPointId;
    detailsOpenRef.current = detailsOpen;

    const clearPreviewHideTimer = useCallback(() => {
      if (previewHideTimerRef.current !== null) {
        window.clearTimeout(previewHideTimerRef.current);
        previewHideTimerRef.current = null;
      }
    }, []);

    const showPreview = useCallback(
      (id: string) => {
        if (!isWorldFit || phone) return;
        if (suppressPreviewRevealRef.current) return;
        clearPreviewHideTimer();
        setPreviewPointId(id);
      },
      [clearPreviewHideTimer, isWorldFit, phone]
    );

    const schedulePreviewHide = useCallback(
      (relatedTarget?: Node | null) => {
        if (
          relatedTarget instanceof Node &&
          detailsPanelRef.current?.contains(relatedTarget)
        )
          return;
        clearPreviewHideTimer();
        previewHideTimerRef.current = window.setTimeout(() => {
          previewHideTimerRef.current = null;
          if (detailsPanelRef.current?.contains(document.activeElement)) return;
          setPreviewPointId(null);
        }, 120);
      },
      [clearPreviewHideTimer]
    );

    const dismissPreview = useCallback(
      (restoreFocus = true) => {
        clearPreviewHideTimer();
        const restoreFromPanel =
          restoreFocus &&
          detailsPanelRef.current?.contains(document.activeElement);
        const id = previewPointId;
        setPreviewPointId(null);
        if (restoreFromPanel && id) {
          suppressPreviewRevealRef.current = true;
          requestAnimationFrame(() => {
            document
              .querySelector<HTMLButtonElement>(
                `[data-point-id="${CSS.escape(id)}"]`
              )
              ?.focus({ preventScroll: true });
            suppressPreviewRevealRef.current = false;
          });
        }
      },
      [clearPreviewHideTimer, previewPointId]
    );

    useEffect(() => {
      if (!isWorldFit || phone) {
        clearPreviewHideTimer();
        setPreviewPointId(null);
      }
    }, [clearPreviewHideTimer, isWorldFit, phone]);

    useEffect(() => () => clearPreviewHideTimer(), [clearPreviewHideTimer]);

    useEffect(() => {
      if (!detailOpen || phone) return;
      const onPointerDown = (event: PointerEvent) => {
        const target = event.target;
        if (!(target instanceof Node)) return;
        if (detailsPanelRef.current?.contains(target)) return;
        if (
          target instanceof Element &&
          (target.closest("[data-company-navigation]") ||
            target.closest("[data-point-id]"))
        )
          return;
        if (previewOpen) dismissPreview(false);
        else onCloseDetails();
      };
      window.addEventListener("pointerdown", onPointerDown, true);
      return () =>
        window.removeEventListener("pointerdown", onPointerDown, true);
    }, [detailOpen, dismissPreview, onCloseDetails, phone, previewOpen]);

    useEffect(() => {
      if (!previewOpen) return;
      const onKey = (event: KeyboardEvent) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        event.stopImmediatePropagation();
        dismissPreview(true);
      };
      window.addEventListener("keydown", onKey, true);
      return () => window.removeEventListener("keydown", onKey, true);
    }, [dismissPreview, previewOpen]);
    useEffect(() => {
      if (!selectedId) setKeepPhoneDetailsOpen(false);
    }, [selectedId]);
    const detailsWidth = Math.min(336, sceneSize.width - 28);
    const catRect = {
      left: detailCat
        ? offsetX + detailCat.box.left * scale - scrollPosition.left
        : 0,
      right: detailCat
        ? offsetX + detailCat.box.right * scale - scrollPosition.left
        : 0,
      top: detailCat
        ? offsetY + detailCat.box.top * scale - scrollPosition.top
        : 0,
      bottom: detailCat
        ? offsetY + detailCat.box.bottom * scale - scrollPosition.top
        : 0,
    };
    const detailsHeight = 460;
    const maxDetailsTop = Math.max(96, sceneSize.height - detailsHeight - 96);
    const headerRect = {
      left: 12,
      right: phone ? sceneSize.width - 12 : 372,
      top: 12,
      bottom: headerBottom,
    };
    const detailCandidates = [
      {
        left: catRect.right + 24,
        top: clamp(catRect.top, 96, maxDetailsTop),
      },
      {
        left: catRect.left - 24 - detailsWidth,
        top: clamp(catRect.top, 96, maxDetailsTop),
      },
      {
        left: clamp(catRect.left, 14, sceneSize.width - detailsWidth - 14),
        top: catRect.top - 24 - detailsHeight,
      },
      {
        left: clamp(catRect.left, 14, sceneSize.width - detailsWidth - 14),
        top: catRect.bottom + 24,
      },
    ].map(candidate => ({
      ...candidate,
      right: candidate.left + detailsWidth,
      bottom: candidate.top + detailsHeight,
    }));
    const fittingPlacement = detailCandidates.find(
      candidate =>
        candidate.left >= 14 &&
        candidate.right <= sceneSize.width - 14 &&
        candidate.top >= 14 &&
        candidate.bottom <= sceneSize.height - 96 &&
        !rectsOverlap(candidate, catRect) &&
        !rectsOverlap(candidate, headerRect)
    );
    const fallbackOnRight =
      sceneSize.width - catRect.right >= catRect.left - 14;
    const detailsLeft =
      fittingPlacement?.left ??
      clamp(
        fallbackOnRight ? catRect.right + 24 : catRect.left - 24 - detailsWidth,
        14,
        Math.max(14, sceneSize.width - detailsWidth - 14)
      );
    const detailsTop =
      fittingPlacement?.top ?? clamp(catRect.top, 96, maxDetailsTop);
    const detailsPlacement = phone
      ? "sheet"
      : fittingPlacement
        ? fittingPlacement.left > catRect.left
          ? "beside"
          : "clear"
        : "fallback";
    const overlayTheme = getPortfolioOverlayTheme(darkMode);
    const detailsId =
      mode === "transactions" ? "transaction-details" : "holding-details";
    const companyMatches = useMemo(() => {
      if (mode !== "transactions" || !focusedCompany) return [];
      return points
        .filter(point => point.company === focusedCompany)
        .sort((left, right) => {
          const leftDate = left.oldestDate ?? "";
          const rightDate = right.oldestDate ?? "";
          if (!leftDate && rightDate) return 1;
          if (leftDate && !rightDate) return -1;
          return (
            leftDate.localeCompare(rightDate) || left.id.localeCompare(right.id)
          );
        });
    }, [focusedCompany, mode, points]);
    const companyIndex = Math.max(
      0,
      companyMatches.findIndex(point => point.id === companyPurchaseId)
    );
    const zeroScreenY = timelineLayout
      ? offsetY + timelineLayout.zeroY * scale - scrollPosition.top
      : 0;
    const monthRowPinned = Boolean(
      mode === "transactions" &&
        timelineLayout &&
        !isWorldFit &&
        (zeroScreenY < headerBottom + 52 ||
          zeroScreenY > sceneSize.height - 110)
    );
    const currentMonth = useMemo(() => {
      if (!timelineLayout || isWorldFit) return null;
      const center = scrollPosition.left + sceneSize.width / 2 - offsetX;
      return (
        timelineLayout.months.find(
          month =>
            center >= month.left * scale &&
            center <= (month.left + month.width) * scale
        ) ?? null
      );
    }, [
      timelineLayout,
      isWorldFit,
      scrollPosition.left,
      sceneSize.width,
      offsetX,
      scale,
    ]);
    const mutedIds = useMemo(() => {
      const ids = new Set<string>();
      points.forEach(point => {
        const searchHidden = Boolean(
          searchTerm && !point.company.toLocaleLowerCase().includes(searchTerm)
        );
        const companyFaded =
          mode === "transactions" &&
          !searchTerm &&
          focusedCompany !== null &&
          companyMatches.length > 0 &&
          point.company !== focusedCompany;
        const questionFaded =
          guidedQuestion !== null &&
          !matchesGuidedQuestion(point, guidedQuestion);
        const costumeFaded =
          activeCostumes.length > 0 &&
          !activeCostumes.some(id => costumesById.get(point.id)?.includes(id));
        if (searchHidden || companyFaded || questionFaded || costumeFaded)
          ids.add(point.id);
      });
      return ids;
    }, [
      activeCostumes,
      companyMatches.length,
      costumesById,
      focusedCompany,
      guidedQuestion,
      mode,
      points,
      searchTerm,
    ]);

    useEffect(() => {
      if (previewPointId && mutedIds.has(previewPointId)) dismissPreview(true);
    }, [dismissPreview, mutedIds, previewPointId]);

    const previewFilterActive =
      guidedQuestion !== null ||
      activeCostumes.length > 0 ||
      Boolean(searchTerm) ||
      (mode === "transactions" && focusedCompany !== null);

    const catRenderData = useMemo(() => {
      if (!layout) return [];
      return layout.cats.flatMap(cat => {
        const point = pointsById.get(cat.id);
        if (!point) return [];
        const visuals = visualsById.get(cat.id)?.visuals ?? {
          sizeNorm: 0.5,
          colorNorm: 0,
          impactNorm: 0,
        };
        const metrics = labelState?.metrics[cat.id];
        const searchMatch =
          !searchTerm || point.company.toLocaleLowerCase().includes(searchTerm);
        const searchHidden = Boolean(searchTerm && !searchMatch);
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
        return [
          {
            cat,
            point,
            entry,
            searchMatch,
            searchHidden,
            muted: mutedIds.has(cat.id),
            costumes: showCostumes ? (costumesById.get(cat.id) ?? []) : [],
            layout: {
              box: cat.box,
              catX: cat.x,
              catY: cat.y,
              labelLines: metrics?.lines ?? [point.company],
              labelWidth: metrics?.width ?? maxLabelWidth,
              returnText:
                metrics?.returnText ?? formatKittyReturn(point, marketProfile),
              dayMoveText: metrics?.dayMoveText ?? formatKittyDayMove(point),
              showLabel: !isWorldFit || scale >= 0.85,
            },
          },
        ];
      });
    }, [
      costumesById,
      darkMode,
      isWorldFit,
      labelState,
      layout,
      marketProfile,
      maxLabelWidth,
      mutedIds,
      pointsById,
      scale,
      searchTerm,
      showCostumes,
      visualsById,
    ]);
    const { playOpening } = useFieldChoreography({
      rootRef: scrollerRef,
      worldRef,
      zeroLineRef,
      pinnedRowRef,
      layout,
      activeDataKey,
      frozen,
      reducedMotion,
      offsetX,
      offsetY,
      scale,
      mutedIds,
      selectedId,
      monthRowPinned,
    });

    useLayoutEffect(() => {
      const scroller = scrollerRef.current;
      if (
        !scroller ||
        !layout?.cats.length ||
        resultKey !== activeDataKey ||
        isWorldFit ||
        openedDataRef.current === activeDataKey
      )
        return;
      scrollToOpening("auto");
      let shouldStageEntrance = true;
      try {
        shouldStageEntrance =
          !entrancePlayedRef.current &&
          window.sessionStorage.getItem(OPENING_ENTRANCE_KEY) !== "true";
      } catch {
        // Storage can be blocked; the entrance remains a one-time enhancement.
      }
      entrancePlayedRef.current = true;
      if (shouldStageEntrance) {
        playOpening();
        try {
          window.sessionStorage.setItem(OPENING_ENTRANCE_KEY, "true");
        } catch {
          // The field still works when session storage is unavailable.
        }
      }
      openedDataRef.current = activeDataKey;
    }, [
      layout,
      resultKey,
      activeDataKey,
      isWorldFit,
      scrollToOpening,
      playOpening,
    ]);

    useLayoutEffect(() => {
      if (selectedId && selectedId !== previousSelectedRef.current) {
        pendingDetailsFocusRef.current = true;
      }
      if (detailsOpen && pendingDetailsFocusRef.current) {
        const active = document.activeElement;
        const navigation =
          active instanceof Element
            ? active.closest("[data-company-navigation]")
            : null;
        if (!navigation) {
          detailsHeadingRef.current?.focus({ preventScroll: true });
          pendingDetailsFocusRef.current = false;
        }
      }
      previousSelectedRef.current = selectedId;
    }, [detailsOpen, selectedId]);

    useLayoutEffect(() => {
      if (selectedId && !detailsOpen && detailsContainedFocusRef.current) {
        const button = document.querySelector<HTMLButtonElement>(
          `[data-point-id="${CSS.escape(selectedId)}"]`
        );
        const scroller = scrollerRef.current;
        const viewportRect = scroller?.getBoundingClientRect();
        const buttonRect = button?.getBoundingClientRect();
        const buttonVisible = Boolean(
          viewportRect &&
            buttonRect &&
            buttonRect.bottom > viewportRect.top &&
            buttonRect.top < viewportRect.bottom &&
            buttonRect.right > viewportRect.left &&
            buttonRect.left < viewportRect.right
        );
        if (
          button &&
          buttonVisible &&
          button.tabIndex >= 0 &&
          !button.closest('[aria-hidden="true"]')
        ) {
          button.focus({ preventScroll: true });
        } else {
          scroller?.focus({ preventScroll: true });
        }
        detailsContainedFocusRef.current = false;
      }
    }, [detailsOpen, selectedId]);

    useEffect(() => {
      const cancelPendingFocus = () => {
        if (companyFocusTimerRef.current !== null) {
          window.clearTimeout(companyFocusTimerRef.current);
          companyFocusTimerRef.current = null;
        }
      };
      window.addEventListener("keydown", cancelPendingFocus);
      window.addEventListener("pointerdown", cancelPendingFocus);
      return () => {
        cancelPendingFocus();
        window.removeEventListener("keydown", cancelPendingFocus);
        window.removeEventListener("pointerdown", cancelPendingFocus);
      };
    }, []);

    useEffect(() => {
      if (
        mode !== "transactions" ||
        !currentMonth ||
        !hasScrolledRef.current ||
        isWorldFit
      )
        return;
      const label = timelineMonthLabel(currentMonth.month, marketProfile);
      if (announcedMonthRef.current === label) return;
      if (announcedMonthRef.current === null) {
        announcedMonthRef.current = label;
        return;
      }
      const timer = window.setTimeout(() => {
        announcedMonthRef.current = label;
        setMonthStatus(`Showing ${label}.`);
      }, 400);
      return () => window.clearTimeout(timer);
    }, [currentMonth, isWorldFit, marketProfile, mode]);

    const navigateCompanyPurchase = (direction: -1 | 1) => {
      if (companyMatches.length < 2) return;
      const nextIndex =
        (companyIndex + direction + companyMatches.length) %
        companyMatches.length;
      const next = companyMatches[nextIndex];
      setCompanyPurchaseId(next.id);
      if (phone) setKeepPhoneDetailsOpen(true);
      onSelect(next.id);
      scrollToCat(next.id);
      if (companyFocusTimerRef.current !== null)
        window.clearTimeout(companyFocusTimerRef.current);
      companyFocusTimerRef.current = window.setTimeout(
        () => {
          companyFocusTimerRef.current = null;
          if (!document.querySelector("[data-company-navigation]")) return;
          if (phone) return;
          const button = document.querySelector<HTMLButtonElement>(
            `[data-point-id="${CSS.escape(next.id)}"]`
          );
          const rect = button?.getBoundingClientRect();
          if (
            button &&
            rect &&
            rect.bottom > 0 &&
            rect.top < window.innerHeight &&
            rect.right > 0 &&
            rect.left < window.innerWidth
          )
            button.focus({ preventScroll: true });
        },
        reducedMotion || isWorldFit ? 0 : 500
      );
    };

    const closeDetails = useCallback(() => {
      setKeepPhoneDetailsOpen(false);
      onCloseDetails();
    }, [onCloseDetails]);

    const renderCompanyNavigation = (embedded: boolean) => {
      if (
        mode !== "transactions" ||
        !focusedCompany ||
        companyMatches.length === 0
      )
        return null;
      return (
        <div
          role="group"
          aria-label={`${companyMatches.length} purchases of ${focusedCompany}`}
          data-company-navigation
          className={
            embedded
              ? `sticky bottom-0 z-10 mx-3 mb-3 flex items-center gap-2 rounded-full border px-3 py-2 shadow-[0_6px_18px_-12px_rgba(41,37,36,.28)] ${darkMode ? "border-[#607d85] bg-[#142022] text-stone-100" : "border-[#76706a] bg-white text-stone-900"}`
              : `fixed left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full border px-3 py-2 shadow-[0_6px_18px_-12px_rgba(41,37,36,.28)] ${darkMode ? "border-[#607d85] bg-[#142022] text-stone-100" : "border-[#76706a] bg-white text-stone-900"}`
          }
          style={
            embedded
              ? undefined
              : {
                  bottom: "calc(92px + env(safe-area-inset-bottom))",
                  maxWidth: "calc(100vw - 24px)",
                }
          }
        >
          <span className="min-w-0 truncate font-mono text-[12px]">
            {companyMatches.length}{" "}
            {companyMatches.length === 1 ? "purchase" : "purchases"} of{" "}
            {focusedCompany}
          </span>
          <span
            className={`shrink-0 font-mono text-[12px] tabular-nums ${
              darkMode ? "text-stone-300" : "text-stone-600"
            }`}
          >
            {companyIndex + 1}/{companyMatches.length}
          </span>
          {companyMatches.length > 1 && (
            <>
              <button
                type="button"
                aria-label={`Previous purchase of ${focusedCompany}`}
                onClick={() => navigateCompanyPurchase(-1)}
                className="grid min-h-11 min-w-11 place-items-center rounded-full transition active:scale-95"
              >
                <ChevronLeft aria-hidden="true" size={18} />
              </button>
              <button
                type="button"
                aria-label={`Next purchase of ${focusedCompany}`}
                onClick={() => navigateCompanyPurchase(1)}
                className="grid min-h-11 min-w-11 place-items-center rounded-full transition active:scale-95"
              >
                <ChevronRight aria-hidden="true" size={18} />
              </button>
            </>
          )}
          <button
            type="button"
            aria-label={`Clear ${focusedCompany} purchase focus`}
            onClick={() => {
              onClearCompany();
              setCompanyPurchaseId(null);
              if (embedded)
                detailsHeadingRef.current?.focus({ preventScroll: true });
              else scrollerRef.current?.focus({ preventScroll: true });
            }}
            className="grid min-h-11 min-w-11 place-items-center rounded-full transition active:scale-95"
          >
            <X aria-hidden="true" size={16} />
          </button>
        </div>
      );
    };

    return (
      <>
        <h2 id="portfolio-field-title" className="sr-only">
          {mode === "transactions"
            ? "Transactions kitty field"
            : "Holdings kitty field"}
        </h2>
        <p id="portfolio-field-description" className="sr-only">
          {mode === "transactions"
            ? "Purchases by month and unrealized profit or loss. Older purchases are left and newer purchases are right. Gains sit above the shared line and losses below it. Purchases without a date have their own No date column."
            : "Each kitty is one holding. Bigger kitties represent more money in the active lens. Scroll in any direction to meet the rest."}
        </p>
        <div className="sr-only" role="status" aria-atomic="true">
          {awaitingLayout ? "Updating field layout…" : (error ?? "")}
        </div>
        <div className="sr-only" role="status" aria-atomic="true">
          {monthStatus}
        </div>
        <div className="sr-only" role="status" aria-atomic="true">
          {focusedCompany
            ? `${companyMatches.length} purchases of ${focusedCompany} focused.`
            : ""}
        </div>
        <div
          className="sr-only"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          {previewAnnouncement}
        </div>
        <section
          ref={scrollerRef}
          id="kitty-field"
          tabIndex={0}
          aria-labelledby="portfolio-field-title"
          aria-describedby="portfolio-field-description"
          aria-busy={awaitingLayout}
          data-kitty-viewport
          data-field-motion={frozen ? "resting" : "active"}
          data-layout-pending={pending}
          data-month-row-pinned={monthRowPinned || undefined}
          style={{
            scrollPaddingTop: headerBottom + (monthRowPinned ? 112 : 60),
          }}
          className={`kitty-scroll-viewport relative z-10 h-[100dvh] w-screen overflow-auto bg-white dark:bg-[#101617] ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
          onPointerDownCapture={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endPointerDrag}
          onPointerCancel={endPointerDrag}
          onClickCapture={handleClickCapture}
          onScroll={event => {
            hasScrolledRef.current = true;
            if (scrollFrameRef.current !== null) return;
            scrollFrameRef.current = requestAnimationFrame(() => {
              scrollFrameRef.current = null;
              const scroller = scrollerRef.current;
              if (!scroller) return;
              setScrollPosition({
                left: scroller.scrollLeft,
                top: scroller.scrollTop,
              });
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
              ref={worldRef}
              className="kitty-world relative left-0 top-0"
              style={{
                width: worldWidth,
                height: worldHeight,
              }}
            >
              {mode === "transactions" && timelineLayout && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  data-timeline-axis
                >
                  <div
                    ref={zeroLineRef}
                    data-timeline-zero-line
                    className={
                      darkMode
                        ? "absolute left-0 border-t-2 border-[#a6c2cc]"
                        : "absolute left-0 border-t-2 border-[#44403c]"
                    }
                    style={{ top: timelineLayout.zeroY, width: layout.width }}
                  />
                  <span
                    className={
                      darkMode
                        ? "absolute -translate-y-1/2 bg-[#101617] px-1 font-mono text-[12px] font-bold text-stone-200"
                        : "absolute -translate-y-1/2 bg-white px-1 font-mono text-[12px] font-bold text-stone-800"
                    }
                    style={{ left: 4, top: timelineLayout.zeroY }}
                  >
                    0
                  </span>
                  {timelineLayout.months.map(month => (
                    <div
                      key={`month-${month.month ?? "none"}`}
                      data-month={month.month ?? "none"}
                      className={
                        darkMode
                          ? "absolute bottom-0 top-0 border-l border-[#284149]/45"
                          : "absolute bottom-0 top-0 border-l border-[#d6d3d1]/70"
                      }
                      style={{
                        left: month.left,
                        width: month.width,
                        height: layout.height,
                      }}
                    />
                  ))}
                  {timelineLayout.months
                    .filter(
                      month => month.month !== null && month.month % 12 === 0
                    )
                    .map(month => (
                      <div
                        key={`year-${month.month}`}
                        className={
                          darkMode
                            ? "absolute bottom-0 top-0 w-px bg-[#70b9e8]"
                            : "absolute bottom-0 top-0 w-px bg-[#1d6fa5]"
                        }
                        style={{ left: month.left, height: layout.height }}
                      />
                    ))}
                  {!monthRowPinned &&
                    timelineLayout.months
                      .filter(month => month.count > 0)
                      .map(month => (
                        <span
                          key={`label-${month.month ?? "none"}`}
                          data-month-label
                          className={
                            darkMode
                              ? "absolute -translate-x-1/2 whitespace-nowrap bg-[#101617] px-1 font-mono text-[12px] font-medium text-stone-200"
                              : "absolute -translate-x-1/2 whitespace-nowrap bg-white px-1 font-mono text-[12px] font-medium text-stone-700"
                          }
                          style={{
                            left: month.left + month.width / 2,
                            top: timelineLayout.zeroY + 6,
                          }}
                        >
                          {timelineMonthLabel(month.month, marketProfile)}
                        </span>
                      ))}
                </div>
              )}
              {catRenderData.map(
                ({
                  cat,
                  point,
                  entry,
                  searchMatch,
                  searchHidden,
                  muted,
                  costumes,
                  layout: catLayout,
                }) => (
                  <div
                    key={cat.id}
                    data-cat-id={cat.id}
                    data-motion-order={motionOrder.get(cat.id)}
                    aria-hidden={searchHidden || undefined}
                    className="kitty-position"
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
                      focused={
                        selectedId === cat.id || previewPointId === cat.id
                      }
                      frozen={frozen}
                      searchHidden={searchHidden}
                      searchTerm={searchTerm}
                      searchMatch={searchMatch}
                      showBadges={showBadges}
                      showHalos={showHalos}
                      darkMode={darkMode}
                      costumes={costumes}
                      marketProfile={marketProfile}
                      focusRingWidth={2 / scale}
                      focusRingOffset={2 / scale}
                      stateRingScale={1 / scale}
                      focusScrollMarginTop={headerBottom + 12}
                      focusScrollMarginBottom={
                        window.innerWidth <= 661 ? 92 : 96
                      }
                      inView={visibleCatIds.has(cat.id)}
                      pageVisible={pageVisible}
                      transaction={mode === "transactions"}
                      detailsId={
                        detailOpen && detailPointId === cat.id
                          ? detailsId
                          : undefined
                      }
                      detailsCapability
                      muted={muted}
                      tabIndexOverride={
                        searchTerm
                          ? cat.id === activeMatchId
                            ? 0
                            : -1
                          : isWorldFit && previewFilterActive && muted
                            ? -1
                            : 0
                      }
                      layout={catLayout}
                      onHover={() => {
                        if (!muted) showPreview(cat.id);
                      }}
                      onLeave={schedulePreviewHide}
                      onPreviewActivate={
                        isWorldFit && !phone && !muted
                          ? id => {
                              showPreview(id);
                              requestAnimationFrame(() =>
                                detailsHeadingRef.current?.focus({
                                  preventScroll: true,
                                })
                              );
                            }
                          : undefined
                      }
                      onFocused={(id, keyboard) => {
                        revealFocusedCat(id);
                        if (keyboard && !muted && isWorldFit && !phone) {
                          setPreviewAnnouncement("");
                          requestAnimationFrame(() =>
                            setPreviewAnnouncement(
                              `${point.company} details preview opened.`
                            )
                          );
                        }
                      }}
                      guidedFilterActive={guidedQuestion !== null}
                      guidedMatch={
                        guidedQuestion === null ||
                        matchesGuidedQuestion(point, guidedQuestion)
                      }
                      onClick={handleCatClick}
                    />
                  </div>
                )
              )}
              <div id="after-kitty-field" tabIndex={-1} className="sr-only">
                End of kitty field
              </div>
            </div>
          )}
          {mode === "transactions" && timelineLayout && (
            <div
              ref={pinnedRowRef}
              aria-hidden="true"
              data-pinned-month-row
              className={`pointer-events-none fixed left-0 right-0 z-20 h-11 overflow-hidden border-b backdrop-blur-[2px] ${
                darkMode
                  ? "border-[#49636a] bg-[#101617]/92 text-stone-200"
                  : "border-stone-300 bg-white/92 text-stone-700"
              }`}
              style={{ top: headerBottom + 8, opacity: monthRowPinned ? 1 : 0 }}
            >
              {timelineLayout.months.map(month => {
                const screenLeft =
                  offsetX +
                  (month.left + month.width / 2) * scale -
                  scrollPosition.left;
                if (screenLeft < -60 || screenLeft > sceneSize.width + 60)
                  return null;
                const parts = timelineMonthParts(month.month, marketProfile);
                const current = currentMonth?.month === month.month;
                return (
                  <span
                    key={`pinned-${month.month ?? "none"}`}
                    data-current-month={current || undefined}
                    className={`absolute top-0 flex h-full -translate-x-1/2 flex-col items-center justify-center font-mono text-[12px] leading-[14px] ${
                      current ? "font-bold" : "font-medium"
                    }`}
                    style={{ left: screenLeft }}
                  >
                    <span>{parts.month}</span>
                    <span>{parts.year}</span>
                  </span>
                );
              })}
            </div>
          )}
          {!phone && (
            <AnimatePresence>
              {detailOpen && detailPoint && detailCat && (
                <motion.section
                  ref={detailsPanelRef}
                  id={detailsId}
                  data-details-placement={detailsPlacement}
                  data-preview={previewOpen || undefined}
                  aria-labelledby={`${detailsId}-title`}
                  initial={
                    reducedMotion ? false : { opacity: 1, y: 12, scale: 0.98 }
                  }
                  animate={{ y: 0, scale: 1 }}
                  onFocusCapture={() => {
                    if (detailsOpen) detailsContainedFocusRef.current = true;
                    if (previewOpen) clearPreviewHideTimer();
                  }}
                  onBlurCapture={event => {
                    const next = event.relatedTarget;
                    if (
                      previewOpen &&
                      (!(next instanceof Node) ||
                        !event.currentTarget.contains(next))
                    ) {
                      if (
                        !(next instanceof Element) ||
                        !next.closest("[data-point-id]")
                      )
                        schedulePreviewHide(next);
                    }
                    if (
                      detailsOpen &&
                      (!(next instanceof Node) ||
                        !event.currentTarget.contains(next))
                    )
                      detailsContainedFocusRef.current = false;
                  }}
                  onMouseEnter={previewOpen ? clearPreviewHideTimer : undefined}
                  onMouseLeave={
                    previewOpen
                      ? event =>
                          schedulePreviewHide(
                            event.relatedTarget as Node | null
                          )
                      : undefined
                  }
                  exit={
                    reducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: 10, scale: 0.98 }
                  }
                  transition={{
                    duration: reducedMotion ? 0 : 0.22,
                    ease: [0.23, 1, 0.32, 1],
                  }}
                  className={`fixed z-40 overflow-x-hidden overflow-y-auto rounded-2xl border backdrop-blur ${overlayTheme.panel}`}
                  style={{
                    left: detailsLeft,
                    top: detailsTop,
                    width: detailsWidth,
                    maxHeight: `calc(100dvh - ${detailsTop + (mode === "transactions" && focusedCompany ? 156 : 96)}px)`,
                  }}
                >
                  <PortfolioDetailsContent
                    point={detailPoint}
                    marketProfile={marketProfile}
                    darkMode={darkMode}
                    detailsId={detailsId}
                    headingRef={detailsHeadingRef}
                    onClose={
                      previewOpen ? () => dismissPreview(true) : onCloseDetails
                    }
                  />
                </motion.section>
              )}
            </AnimatePresence>
          )}
          {phone && selectedPoint && selectedCat && (
            <PhoneDetailsDialog
              id={detailsId}
              open={detailsOpen}
              onClose={closeDetails}
              labelledBy={`${detailsId}-title`}
              headingRef={detailsHeadingRef}
              bottomOffset={76}
              panelClass={overlayTheme.panel}
              handleClass={darkMode ? "bg-[#607d85]" : "bg-stone-300"}
              onFocusCapture={() => {
                detailsContainedFocusRef.current = true;
              }}
              onBlurCapture={event => {
                const next = event.relatedTarget;
                if (
                  !(next instanceof Node) ||
                  !event.currentTarget.contains(next)
                )
                  detailsContainedFocusRef.current = false;
              }}
            >
              <PortfolioDetailsContent
                point={selectedPoint}
                marketProfile={marketProfile}
                darkMode={darkMode}
                detailsId={detailsId}
                headingRef={detailsHeadingRef}
                onClose={closeDetails}
                stickyHeader
              />
              {renderCompanyNavigation(true)}
            </PhoneDetailsDialog>
          )}
        </section>
        {!phone && renderCompanyNavigation(false)}
      </>
    );
  }
);

export default PortfolioField;
