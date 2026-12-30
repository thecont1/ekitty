/**
 * Inkfield Menagerie: a full-bleed white portfolio chart in which the supplied
 * ekitty line icon is the data mark; colour, scale, placement, and badges are data.
 */

import PortfolioKittySvg from "@/components/PortfolioKittySvg";
import { CatGlyph, type VisiblePoint } from "@/components/CatGlyph";
import HoldingsField, {
  type HoldingsFieldHandle,
} from "@/components/HoldingsField";
import PortfolioFieldControls from "@/components/PortfolioFieldControls";
import PortfolioDrawer from "@/components/PortfolioDrawer";
import PortfolioHeader from "@/components/PortfolioHeader";
import PortfolioLegend from "@/components/PortfolioLegend";
import { usePortfolioStats } from "@/hooks/usePortfolioStats";
import {
  asHoldingPoints,
  asTransactionPoints,
  formatCurrency,
  formatPrice,
  parsePortfolioCsv,
  type PortfolioLot,
  type PortfolioPoint,
} from "@/lib/portfolio";
import {
  clamp,
  deriveHoldingVisuals,
  getKittyEmphasis,
  getKittyPigment,
  getKittyRadius,
  type VisualLens,
} from "@/lib/portfolioVisuals";
import {
  closeTopOverlay,
  readShowHalos,
  writeShowHalos,
} from "@/lib/portfolioOverlays";
import { deriveCostumeStates, type CostumeId } from "@/lib/portfolioCostumes";
import { buildMrBunglesDigest } from "@/lib/mrBunglesDigest";
import {
  getMarketProfile,
  formatMarketDate,
  formatMarketMonth,
  formatMarketNumber,
  type MarketProfile,
  type MarketProfileId,
} from "@shared/marketProfiles";
import MrBungles from "@/components/MrBungles";
import { getPortfolioOverlayTheme } from "@/lib/portfolioOverlayTheme";
import {
  getPortfolioFooterClassName,
  PORTFOLIO_FOOTER_SEPARATOR_CLASS,
} from "@/lib/portfolioFooter";
import {
  advanceFieldRest,
  kittyCollisionRadius,
  separatePairwise,
  settleFieldNodes,
  type FieldRestState,
} from "@/lib/kittyField";
import { parsePortfolioResponse } from "@/lib/portfolioLoader";
import {
  clampTimelinePan,
  legendShouldAutoOpen,
  writeLegendSeen,
} from "@/lib/uiState";
import { AnimatePresence, motion } from "framer-motion";
import { gsap } from "gsap";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { toast } from "sonner";
import { Link } from "wouter";

export { CatGlyph } from "@/components/CatGlyph";

type ViewMode = "holdings" | "transactions";
type TaxFilter = "all" | "highlight" | "isolate";
type SimNode = { x: number; y: number; vx: number; vy: number };
type Timeline = {
  months: number[];
  indexFor: Record<string, number>;
  hasDates: boolean;
};
type TimelineGesture = "idle" | "pan";
type TimelineDrag = {
  startX: number;
  startY: number;
  startPanX: number;
  pointerId: number;
  gesture: TimelineGesture;
};

const PORTFOLIO_CSV_URL = "/data/portfolio.csv";
const PORTFOLIO_STORAGE_KEY = "ekitty-portfolio-csv";
const BADGES_STORAGE_KEY = "ekitty-show-pnl-badges-v1";
const COSTUMES_STORAGE_KEY = "ekitty-show-costumes-v1";
const MARKET_STORAGE_KEY = "ekitty-market-v1";
const SHOCKING_PINK = "#ff1493";

function hash(value: string) {
  return (
    Array.from(value).reduce(
      (result, character) =>
        ((result << 5) - result + character.charCodeAt(0)) | 0,
      0
    ) >>> 0
  );
}

function scale(
  value: number,
  min: number,
  max: number,
  outputMin: number,
  outputMax: number
) {
  if (max === min) return (outputMin + outputMax) / 2;
  return outputMin + ((value - min) / (max - min)) * (outputMax - outputMin);
}

function serialFromDate(date?: string) {
  if (!date) return undefined;
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime())
    ? undefined
    : parsed.getFullYear() * 12 + parsed.getMonth();
}

function labelMonth(serial: number, marketProfile: MarketProfile) {
  return formatMarketMonth(serial, marketProfile);
}

function formatTransactionDate(
  date: string | undefined,
  marketProfile: MarketProfile
) {
  return date ? formatMarketDate(date, marketProfile) : "Date unavailable";
}

function createTimeline(points: PortfolioPoint[]): Timeline {
  const dated = points
    .map(point => serialFromDate(point.oldestDate))
    .filter((value): value is number => value !== undefined);
  const now = new Date();
  const fallbackEnd = now.getFullYear() * 12 + now.getMonth();
  const start = dated.length ? Math.min(...dated) - 1 : fallbackEnd - 11;
  const end = dated.length ? Math.max(...dated, fallbackEnd) + 1 : fallbackEnd;
  const span = clamp(end - start + 1, 6, 48);
  const months = Array.from({ length: span }, (_, index) => start + index);
  const indexFor: Record<string, number> = {};
  points.forEach(point => {
    const serial = serialFromDate(point.oldestDate);
    indexFor[point.id] =
      serial === undefined
        ? hash(point.id) % months.length
        : clamp(serial - start, 0, months.length - 1);
  });
  return { months, indexFor, hasDates: dated.length > 0 };
}

export default function Home() {
  const [records, setRecords] = useState<PortfolioLot[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>("holdings");
  const [visualLens, setVisualLens] = useState<VisualLens>("portfolio-impact");
  const [taxFilter, setTaxFilter] = useState<TaxFilter>("all");
  const [showEtfs, setShowEtfs] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [repulsion] = useState(0.62);
  const [frozen, setFrozen] = useState(false);
  const [showPnlBadges, setShowPnlBadges] = useState(() => {
    // Explicit user choice wins over the prefers-contrast auto-enable, so a
    // manual off is never re-flipped on a future visit.
    try {
      const stored = window.localStorage.getItem(BADGES_STORAGE_KEY);
      if (stored !== null) return stored === "true";
    } catch {
      /* storage blocked — fall through to media query */
    }
    try {
      return window.matchMedia("(prefers-contrast: more)").matches;
    } catch {
      return false;
    }
  });
  const [showHalos, setShowHalos] = useState(() =>
    readShowHalos(window.localStorage)
  );
  const [showCostumes, setShowCostumes] = useState(() => {
    try {
      return window.localStorage.getItem(COSTUMES_STORAGE_KEY) !== "false";
    } catch {
      return true;
    }
  });
  const [marketId, setMarketId] = useState<MarketProfileId>(() => {
    try {
      return getMarketProfile(window.localStorage.getItem(MARKET_STORAGE_KEY))
        .id;
    } catch {
      return "india";
    }
  });
  const marketProfile = getMarketProfile(marketId);
  const [showBadgesToast, setShowBadgesToast] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [legendOpen, setLegendOpen] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusedCompany, setFocusedCompany] = useState<string | null>(null);
  const [companyQuery, setCompanyQuery] = useState("");
  const [findOpen, setFindOpen] = useState(false);
  const [activeMatchIndex, setActiveMatchIndex] = useState(0);
  const [searchStatus, setSearchStatus] = useState("");
  const [uploadNotice, setUploadNotice] = useState<{
    kind: "error" | "success";
    message: string;
  } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [sceneSize, setSceneSize] = useState({ width: 1200, height: 800 });
  const [visibleMonthCount, setVisibleMonthCount] = useState(24);
  const [requestedMonthWindowStart, setRequestedMonthWindowStart] = useState(0);
  const [timelineGesture, setTimelineGesture] =
    useState<TimelineGesture>("idle");
  const [timelinePanOffset, setTimelinePanOffset] = useState(0);
  const [canvasPanY, setCanvasPanY] = useState(0);
  const [isWorldFit, setIsWorldFit] = useState(false);
  const [mousePosition, setMousePosition] = useState({
    x: 0,
    y: 0,
    visible: false,
  });
  const [dataUpdatedAt, setDataUpdatedAt] = useState<string | null>(null);
  const [fieldAwake, setFieldAwake] = useState(true);
  const [, repaint] = useState(0);
  const nodes = useRef<Record<string, SimNode>>({});
  const frame = useRef<number | null>(null);
  const fieldRestRef = useRef<FieldRestState>({ elapsedMs: 0, quietMs: 0 });
  const lastPaintRef = useRef(0);
  const litterboxRef = useRef<HTMLButtonElement | null>(null);
  const drawerInvokerRef = useRef<HTMLElement | null>(null);
  const helpButtonRef = useRef<HTMLButtonElement | null>(null);
  const findButtonRef = useRef<HTMLButtonElement | null>(null);
  const findInputRef = useRef<HTMLInputElement | null>(null);
  const holdingsFieldRef = useRef<HoldingsFieldHandle | null>(null);
  const searchStatusTimer = useRef<number | null>(null);
  const timelineScroller = useRef<HTMLDivElement | null>(null);
  const horizontalDrag = useRef<TimelineDrag | null>(null);
  const camera = useRef({ x: 0, y: 0, scale: 1 });
  const gridWorld = useRef<HTMLDivElement | null>(null);
  const kittyWorld = useRef<HTMLElement | null>(null);
  const datelineWorld = useRef<HTMLDivElement | null>(null);
  const cameraTween = useRef<gsap.core.Tween | null>(null);
  const wheelZoomRemainder = useRef(0);
  const hasPositionedLatestWindow = useRef(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPrefersReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const reducedMotion = Boolean(prefersReducedMotion);
  // Reduced motion pauses the field without touching the user's own Freeze choice,
  // so their intent is preserved when the OS preference is toggled back off.
  const effectiveFrozen = frozen || reducedMotion;
  const fieldIsMoving =
    viewMode === "transactions" &&
    fieldAwake &&
    !effectiveFrozen &&
    timelineGesture !== "pan";
  const wakeField = useCallback(() => {
    fieldRestRef.current = { elapsedMs: 0, quietMs: 0 };
    setFieldAwake(true);
  }, []);
  const overlayTheme = getPortfolioOverlayTheme(darkMode);

  const closeHoldingDetails = useCallback(() => {
    const id = selectedId;
    setSelectedId(null);
    if (id)
      requestAnimationFrame(() => {
        const button = document.querySelector<HTMLButtonElement>(
          `[data-point-id="${CSS.escape(id)}"]`
        );
        const scroller = document.querySelector<HTMLElement>(
          "[data-kitty-viewport]"
        );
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
      });
  }, [selectedId]);

  const closeLegend = useCallback(() => {
    setLegendOpen(false);
    writeLegendSeen(window.localStorage);
    requestAnimationFrame(() =>
      helpButtonRef.current?.focus({ preventScroll: true })
    );
  }, []);

  const openDrawer = useCallback(() => {
    drawerInvokerRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setDrawerOpen(true);
  }, []);

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
    requestAnimationFrame(() =>
      (drawerInvokerRef.current ?? litterboxRef.current)?.focus({
        preventScroll: true,
      })
    );
  }, []);

  const toggleFind = useCallback(() => {
    const next = !findOpen;
    setFindOpen(next);
    requestAnimationFrame(() => {
      if (next) findInputRef.current?.focus({ preventScroll: true });
      else findButtonRef.current?.focus({ preventScroll: true });
    });
  }, [findOpen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      closeTopOverlay(
        { drawerOpen, legendOpen, selectedId },
        {
          closeDrawer,
          closeLegend,
          closeSelected: closeHoldingDetails,
          markLegendSeen: () => writeLegendSeen(window.localStorage),
        },
        event
      );
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    drawerOpen,
    legendOpen,
    selectedId,
    closeHoldingDetails,
    closeLegend,
    closeDrawer,
  ]);

  const eligibleRecords = useMemo(
    () => (showEtfs ? records : records.filter(record => !record.isETF)),
    [records, showEtfs]
  );
  const etfLotCount = useMemo(
    () => records.filter(record => record.isETF).length,
    [records]
  );
  const portfolioStats = usePortfolioStats(eligibleRecords, marketProfile);
  const transactionPoints = useMemo(
    () => asTransactionPoints(eligibleRecords, marketProfile),
    [eligibleRecords, marketProfile]
  );
  const points = useMemo(
    () =>
      viewMode === "holdings"
        ? asHoldingPoints(eligibleRecords, marketProfile)
        : transactionPoints,
    [eligibleRecords, transactionPoints, viewMode, marketProfile]
  );
  const costumeLayersById = useMemo(
    () =>
      new Map(
        points.map((point): [string, CostumeId[]] => [
          point.id,
          deriveCostumeStates(point, viewMode, points).layers,
        ])
      ),
    [points, viewMode]
  );
  const mrBunglesDigest = useMemo(
    () =>
      buildMrBunglesDigest(
        points,
        viewMode,
        visualLens,
        { includesEtfs: showEtfs, taxFilter, query: companyQuery },
        marketProfile
      ),
    [
      points,
      viewMode,
      visualLens,
      showEtfs,
      taxFilter,
      companyQuery,
      marketProfile,
    ]
  );
  const filteredPoints = useMemo(
    () =>
      taxFilter === "isolate"
        ? points.filter(point => point.taxSensitive)
        : points,
    [points, taxFilter]
  );
  const timeline = useMemo(
    () => createTimeline(transactionPoints),
    [transactionPoints]
  );
  const monthMinimum = Math.min(6, timeline.months.length);
  const monthMaximum = Math.min(24, timeline.months.length);
  const effectiveMonthCount = clamp(
    visibleMonthCount,
    monthMinimum,
    monthMaximum
  );
  const maxMonthWindowStart = Math.max(
    0,
    timeline.months.length - effectiveMonthCount
  );
  const monthWindowStart = clamp(
    requestedMonthWindowStart,
    0,
    maxMonthWindowStart
  );
  const monthWindowEnd = monthWindowStart + effectiveMonthCount;
  const filteredTransactionPoints = useMemo(
    () =>
      taxFilter === "isolate"
        ? transactionPoints.filter(point => point.taxSensitive)
        : transactionPoints,
    [taxFilter, transactionPoints]
  );
  const transactionWindowPoints = filteredTransactionPoints;
  const fieldPoints = useMemo(
    () =>
      viewMode === "transactions" ? transactionWindowPoints : filteredPoints,
    [filteredPoints, transactionWindowPoints, viewMode]
  );
  const fieldWidth = sceneSize.width;
  const transactionStripWidth = (fieldWidth * 3) / Math.max(monthMaximum, 1);
  // Group view must match the viewport exactly: it has no horizontal scroll or
  // pan affordance, so any wider centered world creates unreachable side strips.
  const virtualCanvasWidth =
    viewMode === "transactions"
      ? Math.max(fieldWidth, timeline.months.length * transactionStripWidth)
      : fieldWidth;
  const virtualCanvasHeight =
    viewMode === "transactions"
      ? Math.max(1_560, sceneSize.height * 2.25)
      : sceneSize.height;
  const minCanvasPanX = Math.min(0, fieldWidth - virtualCanvasWidth);
  const physicsWidth = virtualCanvasWidth;
  const transactionLayoutHeight = virtualCanvasHeight;
  const pnlScaleMargin = sceneSize.width < 640 ? 66 : 84;
  const topKittyMargin = 54;
  const pnlBound = useMemo(
    () =>
      Math.max(
        5_000,
        Math.ceil(
          Math.max(1, ...fieldPoints.map(point => Math.abs(point.pnl))) / 5_000
        ) * 5_000
      ),
    [fieldPoints]
  );
  const pnlTicks = useMemo(
    () =>
      Array.from(
        { length: (pnlBound / 5_000) * 2 + 1 },
        (_, index) => -pnlBound + index * 5_000
      ),
    [pnlBound]
  );
  const pnlPosition = useMemo(() => {
    const sorted = [...fieldPoints].sort((left, right) => left.pnl - right.pnl);
    return Object.fromEntries(
      sorted.map((point, index) => [
        point.id,
        sorted.length <= 1 ? 0.5 : index / (sorted.length - 1),
      ])
    );
  }, [fieldPoints]);
  const preparedFieldPoints = useMemo(
    () => deriveHoldingVisuals(fieldPoints, visualLens),
    [fieldPoints, visualLens]
  );
  const fieldPointsById = useMemo(
    () => new Map(preparedFieldPoints.map(point => [point.id, point])),
    [preparedFieldPoints]
  );
  const setCameraTransform = useCallback((x: number, y: number, scale = 1) => {
    camera.current.x = x;
    camera.current.y = y;
    camera.current.scale = scale;
    if (gridWorld.current)
      gsap.set(gridWorld.current, {
        x,
        y,
        scale,
        transformOrigin: "left top",
        force3D: true,
      });
    if (kittyWorld.current)
      gsap.set(kittyWorld.current, {
        x,
        y,
        scale,
        transformOrigin: "left top",
        force3D: true,
      });
    if (datelineWorld.current)
      gsap.set(datelineWorld.current, {
        x,
        scale,
        transformOrigin: "left top",
        force3D: true,
      });
  }, []);

  const settleCamera = useCallback(
    (x: number, y: number, duration = 0.28, scale = 1) => {
      const effectiveDuration = prefersReducedMotion ? 0 : duration;
      cameraTween.current?.kill();
      cameraTween.current = gsap.to(camera.current, {
        x,
        y,
        scale,
        duration: effectiveDuration,
        ease: "power4.out",
        overwrite: "auto",
        onUpdate: () =>
          setCameraTransform(
            camera.current.x,
            camera.current.y,
            camera.current.scale
          ),
        onComplete: () => {
          setTimelinePanOffset(x);
          setCanvasPanY(y);
          cameraTween.current = null;
        },
      });
    },
    [prefersReducedMotion, setCameraTransform]
  );

  const focusMrBunglesTarget = useCallback(
    (id: string) => {
      const point = fieldPointsById.get(id);
      const node = nodes.current[id];
      if (!point) return;
      setFocusedCompany(null);
      setSelectedId(id);
      setHoveredId(null);
      setLegendOpen(false);
      setIsWorldFit(false);
      if (viewMode === "holdings") {
        holdingsFieldRef.current?.focusCat(id);
        return;
      }
      if (!node) return;
      const x =
        viewMode === "transactions"
          ? clamp(fieldWidth * 0.45 - node.x, minCanvasPanX, 0)
          : 0;
      const y = sceneSize.height * 0.42 + window.scrollY - node.y;
      settleCamera(x, y, 0.36, 1);
      const button = Array.from(
        document.querySelectorAll<HTMLButtonElement>("[data-point-id]")
      ).find(candidate => candidate.dataset.pointId === id);
      button?.focus({ preventScroll: true });
    },
    [
      fieldPointsById,
      fieldWidth,
      viewMode,
      sceneSize.height,
      minCanvasPanX,
      settleCamera,
    ]
  );

  const panTimelinePage = useCallback(
    (direction: "earlier" | "later") => {
      setIsWorldFit(false);
      const nextX = clampTimelinePan(
        camera.current.x,
        direction,
        fieldWidth * 0.88,
        minCanvasPanX
      );
      settleCamera(nextX, camera.current.y, prefersReducedMotion ? 0 : 0.28);
    },
    [minCanvasPanX, prefersReducedMotion, fieldWidth, settleCamera]
  );

  const visiblePoints = useMemo<VisiblePoint[]>(() => {
    const maxQty = Math.max(...fieldPoints.map(point => point.qty), 1);
    const compactField = sceneSize.width < 640;
    const minSize = compactField
      ? viewMode === "transactions"
        ? 28
        : 38
      : viewMode === "transactions"
        ? 34
        : 46;
    const maxSize = Math.min(
      compactField
        ? viewMode === "transactions"
          ? 140
          : 212
        : viewMode === "transactions"
          ? 236
          : 440,
      Math.max(minSize, fieldWidth / 1.3)
    );
    return fieldPoints.map(point => {
      const prepared = fieldPointsById.get(point.id);
      const visuals = prepared?.visuals ?? {
        sizeNorm: 0.5,
        colorNorm: 0,
        impactNorm: 0,
      };
      return {
        point,
        size: getKittyRadius(visuals.sizeNorm, minSize, maxSize),
        stroke: scale(point.qty, 0, maxQty, 1.65, 4.5),
        pigment: getKittyPigment(visuals.colorNorm, darkMode),
        emphasis: getKittyEmphasis(visuals.impactNorm, point.pnl),
        bobDuration: clamp(
          3.6 - Math.min(1.75, Math.abs(point.pnlPercent) / 35),
          1.7,
          3.6
        ),
      };
    });
  }, [
    darkMode,
    fieldPoints,
    fieldPointsById,
    fieldWidth,
    sceneSize.width,
    viewMode,
  ]);

  const selected =
    visiblePoints.find(entry => entry.point.id === selectedId)?.point ?? null;
  const hovered =
    visiblePoints.find(entry => entry.point.id === hoveredId)?.point ?? null;
  const searchTerm = companyQuery.trim().toLocaleLowerCase();
  const searchMatches = useMemo(
    () =>
      searchTerm
        ? fieldPoints.filter(point =>
            point.company.toLocaleLowerCase().includes(searchTerm)
          )
        : [],
    [fieldPoints, searchTerm]
  );
  const safeActiveMatchIndex = searchMatches.length
    ? activeMatchIndex % searchMatches.length
    : 0;
  const searchNoun = viewMode === "holdings" ? "holding" : "purchase";
  const queryLabel = companyQuery.trim();

  useEffect(() => {
    setActiveMatchIndex(0);
  }, [searchMatches]);

  useEffect(() => {
    if (!searchTerm) {
      setSearchStatus("");
      return;
    }
    const timer = window.setTimeout(() => {
      setSearchStatus(
        searchMatches.length === 0
          ? `No matching ${searchNoun}s for “${queryLabel}”.`
          : `Match 1 of ${searchMatches.length} for “${queryLabel}”: ${searchMatches[0].company}.`
      );
    }, 500);
    searchStatusTimer.current = timer;
    return () => {
      window.clearTimeout(timer);
      if (searchStatusTimer.current === timer) searchStatusTimer.current = null;
    };
  }, [searchTerm, searchMatches, searchNoun, queryLabel]);

  useEffect(() => {
    if (viewMode !== "holdings" || !searchTerm || !searchMatches.length) return;
    const frame = requestAnimationFrame(() =>
      holdingsFieldRef.current?.focusCat(searchMatches[0].id)
    );
    return () => cancelAnimationFrame(frame);
  }, [searchTerm, viewMode, searchMatches]);

  const handleSearchKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setCompanyQuery("");
      setFindOpen(false);
      requestAnimationFrame(() => {
        if (window.innerWidth < 640)
          findButtonRef.current?.focus({ preventScroll: true });
        else
          document
            .querySelector<HTMLElement>("[data-kitty-viewport]")
            ?.focus({ preventScroll: true });
      });
      return;
    }
    if (
      event.key !== "Enter" ||
      !searchMatches.length ||
      viewMode !== "holdings"
    )
      return;
    event.preventDefault();
    if (searchStatusTimer.current)
      window.clearTimeout(searchStatusTimer.current);
    searchStatusTimer.current = null;
    const nextIndex = (safeActiveMatchIndex + 1) % searchMatches.length;
    const match = searchMatches[nextIndex];
    setActiveMatchIndex(nextIndex);
    holdingsFieldRef.current?.focusCat(match.id);
    setSearchStatus(
      `Match ${nextIndex + 1} of ${searchMatches.length}: ${match.company}.`
    );
  };
  const elapsedYearGuides = useMemo(() => {
    const now = new Date();
    const currentSerial = now.getFullYear() * 12 + now.getMonth();
    return Array.from({ length: 12 }, (_, index) => index + 1)
      .map(years => ({ years, serial: currentSerial - years * 12 }))
      .filter(guide => {
        const monthIndex = timeline.months.indexOf(guide.serial);
        return monthIndex >= 0;
      });
  }, [timeline]);

  const resetViewport = useCallback(() => {
    horizontalDrag.current = null;
    if (viewMode === "holdings") {
      setFocusedCompany(null);
      setCompanyQuery("");
      setTaxFilter("all");
      setHoveredId(null);
      setSelectedId(null);
      setFrozen(false);
      setFindOpen(false);
      setIsWorldFit(false);
      requestAnimationFrame(() => holdingsFieldRef.current?.start());
      return;
    }
    setVisibleMonthCount(monthMaximum);
    setRequestedMonthWindowStart(
      Math.max(0, timeline.months.length - monthMaximum)
    );
    setFocusedCompany(null);
    setCompanyQuery("");
    setTaxFilter("all");
    setHoveredId(null);
    setSelectedId(null);
    setFrozen(false);
    setTimelineGesture("idle");
    // The world origin for the default transaction view is the latest month at top-right.
    setIsWorldFit(false);
    settleCamera(minCanvasPanX, 0, 0.62, 1);
    Object.values(nodes.current).forEach(node => {
      node.vx = 0;
      node.vy = 0;
    });
    wakeField();
    repaint(value => (value + 1) % 10_000);
  }, [
    minCanvasPanX,
    monthMaximum,
    settleCamera,
    timeline.months.length,
    viewMode,
    wakeField,
  ]);

  const toggleWorldFit = useCallback(() => {
    if (viewMode === "holdings") {
      holdingsFieldRef.current?.toggleSeeAll();
      return;
    }
    if (isWorldFit) {
      setIsWorldFit(false);
      settleCamera(minCanvasPanX, 0, 0.46, 1);
      return;
    }
    const availableWidth = Math.max(1, fieldWidth - 28);
    const availableHeight = Math.max(200, sceneSize.height - 60);
    const scale = Math.min(
      1,
      availableWidth / virtualCanvasWidth,
      availableHeight / virtualCanvasHeight
    );
    setIsWorldFit(true);
    settleCamera(
      (fieldWidth - virtualCanvasWidth * scale) / 2,
      Math.max(42, (sceneSize.height - virtualCanvasHeight * scale) / 2),
      0.54,
      scale
    );
  }, [
    isWorldFit,
    fieldWidth,
    minCanvasPanX,
    sceneSize.height,
    settleCamera,
    viewMode,
    virtualCanvasHeight,
    virtualCanvasWidth,
  ]);

  const beginTimelineDrag = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (isWorldFit) {
        setIsWorldFit(false);
        setCameraTransform(minCanvasPanX, 0);
      }
      cameraTween.current?.kill();
      horizontalDrag.current = {
        startX: event.clientX,
        startY: event.clientY,
        startPanX: camera.current.x,
        pointerId: event.pointerId,
        gesture: "idle",
      };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    [isWorldFit, minCanvasPanX, setCameraTransform]
  );

  const moveTimelineDrag = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      const drag = horizontalDrag.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      const deltaX = event.clientX - drag.startX;
      const deltaY = event.clientY - drag.startY;
      if (
        drag.gesture === "idle" &&
        Math.max(Math.abs(deltaX), Math.abs(deltaY)) < 12
      )
        return;
      if (drag.gesture === "idle") {
        drag.gesture = "pan";
        setTimelineGesture(drag.gesture);
      }
      setCameraTransform(
        clamp(drag.startPanX + deltaX, minCanvasPanX, 0),
        camera.current.y
      );
    },
    [minCanvasPanX, setCameraTransform]
  );

  const endTimelineDrag = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      const drag = horizontalDrag.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      if (drag.gesture !== "idle") {
        setTimelinePanOffset(camera.current.x);
        setCanvasPanY(camera.current.y);
      }
      setTimelineGesture("idle");
      horizontalDrag.current = null;
    },
    []
  );

  const scrollTimeline = useCallback(
    (event: React.WheelEvent<HTMLElement>) => {
      if (
        viewMode === "holdings" ||
        Math.abs(event.deltaX) <= Math.abs(event.deltaY)
      )
        return;
      event.preventDefault();
      const nextX = clamp(camera.current.x - event.deltaX, minCanvasPanX, 0);
      setCameraTransform(nextX, camera.current.y);
      setTimelinePanOffset(nextX);
    },
    [minCanvasPanX, setCameraTransform, viewMode]
  );

  useEffect(() => {
    const updateSize = () =>
      setSceneSize({ width: window.innerWidth, height: window.innerHeight });
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, [viewMode]);

  useEffect(() => {
    cameraTween.current?.kill();
    setCameraTransform(minCanvasPanX, 0);
    setTimelinePanOffset(minCanvasPanX);
    setCanvasPanY(0);
  }, [minCanvasPanX, setCameraTransform, viewMode]);

  useEffect(() => {
    setVisibleMonthCount(current => clamp(current, monthMinimum, monthMaximum));
  }, [monthMaximum, monthMinimum, records]);

  useEffect(() => {
    if (!timeline.hasDates || hasPositionedLatestWindow.current) return;
    setRequestedMonthWindowStart(maxMonthWindowStart);
    hasPositionedLatestWindow.current = true;
  }, [maxMonthWindowStart, timeline.hasDates]);

  useEffect(() => {
    setRequestedMonthWindowStart(current =>
      clamp(current, 0, maxMonthWindowStart)
    );
  }, [maxMonthWindowStart]);

  useEffect(() => {
    if (
      viewMode !== "transactions" ||
      !focusedCompany ||
      !timeline.months.length
    )
      return;
    const companyIndices = transactionPoints
      .filter(point => point.company === focusedCompany)
      .map(point => timeline.indexFor[point.id])
      .filter((index): index is number => index !== undefined);
    if (!companyIndices.length) return;
    const focusX = (Math.min(...companyIndices) + 0.5) * transactionStripWidth;
    settleCamera(
      clamp(fieldWidth * 0.5 - focusX, minCanvasPanX, 0),
      camera.current.y,
      0.36
    );
  }, [
    focusedCompany,
    fieldWidth,
    minCanvasPanX,
    settleCamera,
    timeline,
    transactionPoints,
    transactionStripWidth,
    viewMode,
  ]);

  useEffect(
    () => () => {
      cameraTween.current?.kill();
    },
    []
  );

  useEffect(() => {
    if (!reducedMotion) return;
    cameraTween.current?.kill();
    cameraTween.current = null;
    setCameraTransform(
      camera.current.x,
      camera.current.y,
      camera.current.scale
    );
    setTimelinePanOffset(camera.current.x);
    setCanvasPanY(camera.current.y);
  }, [reducedMotion, setCameraTransform]);

  useEffect(() => {
    nodes.current = {};
    setHoveredId(null);
    setSelectedId(null);
    setFocusedCompany(null);
  }, [showEtfs, viewMode]);

  const loadPortfolioCsv = useCallback(() => {
    const stored = localStorage.getItem(PORTFOLIO_STORAGE_KEY);
    if (stored) {
      const parsed = parsePortfolioCsv(stored);
      if (parsed.records.length) {
        setRecords(parsed.records);
        setDataUpdatedAt(new Date().toISOString());
        return;
      }
    }
    fetch(PORTFOLIO_CSV_URL)
      .then(parsePortfolioResponse)
      .then(({ records: nextRecords, lastModified }) => {
        setRecords(nextRecords);
        setDataUpdatedAt(lastModified ?? new Date().toISOString());
        setUploadNotice(null);
      })
      .catch((error: unknown) => {
        setUploadNotice({
          kind: "error",
          message:
            error instanceof Error
              ? error.message
              : "Portfolio download failed.",
        });
      });
  }, []);

  useEffect(() => {
    loadPortfolioCsv();
  }, [loadPortfolioCsv]);

  useEffect(() => {
    setLegendOpen(legendShouldAutoOpen(window.localStorage));
  }, []);

  useEffect(() => {
    // One-time toast when the OS contrast preference auto-enabled badges and
    // the user has not made an explicit choice yet. Declared before the
    // persistence effect below so it observes the pre-write storage state.
    try {
      if (window.localStorage.getItem(BADGES_STORAGE_KEY) !== null) return;
    } catch {
      return;
    }
    let matches = false;
    try {
      matches = window.matchMedia("(prefers-contrast: more)").matches;
    } catch {
      return;
    }
    if (!matches) return;
    const timer = window.setTimeout(
      () => toast("Turned on colour-blind-safe badges."),
      900
    );
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(BADGES_STORAGE_KEY, String(showPnlBadges));
    } catch {
      /* storage blocked */
    }
  }, [showPnlBadges]);

  useEffect(() => {
    writeShowHalos(window.localStorage, showHalos);
  }, [showHalos]);

  useEffect(() => {
    try {
      window.localStorage.setItem(COSTUMES_STORAGE_KEY, String(showCostumes));
    } catch {}
  }, [showCostumes]);

  useEffect(() => {
    try {
      window.localStorage.setItem(MARKET_STORAGE_KEY, marketId);
    } catch {}
  }, [marketId]);

  useEffect(() => {
    if (viewMode !== "transactions") return;
    const nextNodes: Record<string, SimNode> = {};
    visiblePoints.forEach(({ point }, index) => {
      const current = nodes.current[point.id];
      const seed = hash(point.id);
      const padding = 48;
      nextNodes[point.id] = current ?? {
        x: padding + (seed % Math.max(120, physicsWidth - padding * 2)),
        y:
          padding +
          ((seed >>> 8) % Math.max(120, sceneSize.height - padding * 2)),
        vx: ((index % 3) - 1) * 0.04,
        vy: (((index + 1) % 3) - 1) * 0.04,
      };
    });
    nodes.current = nextNodes;
    wakeField();
  }, [fieldWidth, physicsWidth, sceneSize, viewMode, visiblePoints, wakeField]);

  // Physics-affecting controls/layout changes start a bounded settling burst.
  // Once the burst sleeps, no RAF is scheduled until one of these changes or
  // the user interacts with the field again.
  useEffect(() => {
    if (viewMode !== "transactions") return;
    wakeField();
  }, [repulsion, taxFilter, viewMode, visualLens, wakeField]);

  useEffect(() => {
    if (viewMode !== "transactions") {
      setFieldAwake(false);
      return;
    }
    if (!effectiveFrozen) {
      wakeField();
      return;
    }
    const nodeList = visiblePoints
      .map(({ point, size }) => ({ node: nodes.current[point.id], size }))
      .filter((entry): entry is { node: SimNode; size: number } =>
        Boolean(entry.node)
      );
    settleFieldNodes(
      nodeList.map(({ node }) => node),
      {
        width: virtualCanvasWidth,
        height: virtualCanvasHeight,
        radiusFor: (_node, index) => kittyCollisionRadius(nodeList[index].size),
      }
    );
    setFieldAwake(false);
    repaint(value => (value + 1) % 10_000);
  }, [
    effectiveFrozen,
    viewMode,
    virtualCanvasHeight,
    virtualCanvasWidth,
    visiblePoints,
    wakeField,
  ]);

  useEffect(() => {
    if (viewMode !== "transactions" || !fieldIsMoving) return;
    let last = performance.now();
    const tick = (time: number) => {
      const elapsedMs = Math.min(50, Math.max(0, time - last));
      const delta = Math.min(1.4, elapsedMs / 16.67);
      last = time;
      const nodeList = visiblePoints
        .map(({ point, size }) => ({
          node: nodes.current[point.id],
          point,
          size,
        }))
        .filter(
          (
            entry
          ): entry is { node: SimNode; point: PortfolioPoint; size: number } =>
            Boolean(entry.node)
        );
      const previousPositions = nodeList.map(({ node }) => ({
        x: node.x,
        y: node.y,
      }));

      nodeList.forEach(({ node, point, size }) => {
        const seed = hash(point.id);
        const stripWidth = transactionStripWidth;
        const monthIndex =
          timeline.indexFor[point.id] ?? seed % timeline.months.length;
        const anchorX =
          (monthIndex + 0.5) * stripWidth +
          (((seed >>> 10) % 100) / 100 - 0.5) * stripWidth * 0.42;
        const verticalMargin = Math.max(
          pnlScaleMargin,
          Math.min(94, size * 0.4)
        );
        const pnlRatio = pnlPosition[point.id] ?? 0.5;
        const laneJitter =
          (((seed >>> 18) % 100) / 100 - 0.5) * Math.min(12, stripWidth * 0.12);
        const anchorY = Math.max(
          topKittyMargin + size * 0.62,
          verticalMargin +
            (1 - pnlRatio) * (transactionLayoutHeight - verticalMargin * 2) +
            laneJitter
        );
        node.vx += (anchorX - node.x) * 0.0055 * delta;
        node.vy += (anchorY - node.y) * 0.0055 * delta;
      });

      nodeList.forEach(({ node, point, size }) => {
        const margin = Math.max(42, size * 0.62);
        node.vx +=
          (node.x < margin
            ? margin - node.x
            : node.x > physicsWidth - margin
              ? physicsWidth - margin - node.x
              : 0) * 0.008;
        const topBoundary = Math.max(topKittyMargin + size * 0.62, margin);
        node.vy +=
          (node.y < topBoundary
            ? topBoundary - node.y
            : node.y > transactionLayoutHeight - margin
              ? transactionLayoutHeight - margin - node.y
              : 0) * 0.008;
        node.vx *= 0.91;
        node.vy *= 0.91;
        node.x += node.vx * delta;
        node.y += node.vy * delta;

        const stripWidth = transactionStripWidth;
        const monthIndex = timeline.indexFor[point.id] ?? 0;
        const edge = Math.min(Math.max(3, size * 0.08), stripWidth * 0.18);
        node.x = clamp(
          node.x,
          monthIndex * stripWidth + edge,
          (monthIndex + 1) * stripWidth - edge
        );
        if (monthIndex === 0) node.x = Math.max(node.x, size * 0.42);
        if (monthIndex === timeline.months.length - 1)
          node.x = Math.min(node.x, virtualCanvasWidth - size * 0.42);
        const verticalMargin = Math.max(
          pnlScaleMargin,
          Math.min(94, size * 0.4)
        );
        const pnlRatio = pnlPosition[point.id] ?? 0.5;
        const laneY =
          verticalMargin +
          (1 - pnlRatio) * (transactionLayoutHeight - verticalMargin * 2);
        const laneFreedom = Math.max(68, Math.min(180, size * 0.78));
        node.y = clamp(
          node.y,
          Math.max(topKittyMargin + size * 0.62, laneY - laneFreedom),
          laneY + laneFreedom
        );
      });

      separatePairwise(
        nodeList.map(({ node }) => node),
        nodeList.map(({ size }) => kittyCollisionRadius(size)),
        repulsion,
        Math.min(0.42, 0.16 + repulsion * 0.3),
        4
      );

      const maximumStep = nodeList.reduce(
        (maximum, { node }, index) =>
          Math.max(
            maximum,
            Math.hypot(
              node.x - previousPositions[index].x,
              node.y - previousPositions[index].y
            )
          ),
        0
      );
      fieldRestRef.current = advanceFieldRest(
        fieldRestRef.current,
        elapsedMs,
        maximumStep
      );
      if (fieldRestRef.current.sleeping) {
        settleFieldNodes(
          nodeList.map(({ node }) => node),
          {
            width: virtualCanvasWidth,
            height: virtualCanvasHeight,
            radiusFor: (_node, index) =>
              kittyCollisionRadius(nodeList[index].size),
          }
        );
        repaint(value => (value + 1) % 10_000);
        setFieldAwake(false);
        return;
      }
      if (time - lastPaintRef.current >= 33) {
        lastPaintRef.current = time;
        repaint(value => (value + 1) % 10_000);
      }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => {
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, [
    fieldIsMoving,
    physicsWidth,
    pnlPosition,
    pnlScaleMargin,
    repulsion,
    timeline,
    topKittyMargin,
    transactionLayoutHeight,
    transactionStripWidth,
    viewMode,
    virtualCanvasWidth,
    visiblePoints,
  ]);

  const importFile = useCallback((file?: File) => {
    if (!file) return;
    file
      .text()
      .then(text => {
        const parsed = parsePortfolioCsv(text);
        if (parsed.error) {
          setUploadNotice({ kind: "error", message: parsed.error });
          return;
        }
        localStorage.setItem(PORTFOLIO_STORAGE_KEY, text);
        setRecords(parsed.records);
        setDataUpdatedAt(new Date().toISOString());
        setUploadNotice({
          kind: "success",
          message: `${parsed.records.length} lots loaded into the field.`,
        });
        setSelectedId(null);
        setHoveredId(null);
        setTaxFilter("all");
      })
      .catch(() => {
        setUploadNotice({
          kind: "error",
          message: "The portfolio file could not be read.",
        });
      });
  }, []);

  const tooltipNode = hovered ? nodes.current[hovered.id] : null;
  const hoveredPnlClass = hovered
    ? hovered.pnl > 0
      ? darkMode
        ? "text-[#4ade80]"
        : "text-emerald-700"
      : hovered.pnl < 0
        ? darkMode
          ? "text-[#ff6b6b]"
          : "text-[#c52222]"
        : darkMode
          ? "text-stone-300"
          : "text-stone-600"
    : "";
  const activeCanvasPanX = timelinePanOffset;
  const activeCanvasPanY = canvasPanY;
  const mouseToyActive = mousePosition.visible && !reducedMotion && !drawerOpen;

  useEffect(() => {
    const onBlur = () =>
      setMousePosition(current => ({ ...current, visible: false }));
    window.addEventListener("blur", onBlur);
    return () => window.removeEventListener("blur", onBlur);
  }, []);

  return (
    <>
      <PortfolioHeader
        stats={portfolioStats}
        hasPortfolio={records.length > 0}
        darkMode={darkMode}
        marketProfile={marketProfile}
        onOpenPortfolio={() => {
          setViewMode("holdings");
          openDrawer();
        }}
        onFind={toggleFind}
        findOpen={findOpen}
        findButtonRef={findButtonRef}
      />
      <main
        data-mouse-cursor={mouseToyActive}
        onPointerMove={event => {
          if (
            event.pointerType === "mouse" &&
            event.currentTarget.contains(event.target as Node)
          )
            setMousePosition({
              x: event.clientX,
              y: event.clientY,
              visible: true,
            });
          else
            setMousePosition(current =>
              current.visible ? { ...current, visible: false } : current
            );
        }}
        onPointerDownCapture={event => {
          if (event.pointerType !== "mouse")
            setMousePosition(current =>
              current.visible ? { ...current, visible: false } : current
            );
        }}
        onPointerEnter={event => {
          if (
            event.pointerType === "mouse" &&
            event.currentTarget.contains(event.target as Node)
          )
            setMousePosition({
              x: event.clientX,
              y: event.clientY,
              visible: true,
            });
        }}
        onPointerLeave={() =>
          setMousePosition(current => ({ ...current, visible: false }))
        }
        className={
          darkMode
            ? "dark relative min-h-[100dvh] w-screen bg-[#101617] text-stone-100"
            : "relative min-h-[100dvh] w-screen bg-white text-stone-900"
        }
      >
        <PortfolioFieldControls
          darkMode={darkMode}
          drawerOpen={drawerOpen}
          isWorldFit={isWorldFit}
          legendOpen={legendOpen}
          litterboxRef={litterboxRef}
          helpButtonRef={helpButtonRef}
          onToggleDrawer={() => {
            if (drawerOpen) closeDrawer();
            else openDrawer();
          }}
          onStart={resetViewport}
          onToggleSeeAll={toggleWorldFit}
          onToggleTheme={() => setDarkMode(current => !current)}
          onToggleHelp={() => {
            if (legendOpen) closeLegend();
            else {
              setSelectedId(null);
              setLegendOpen(true);
            }
          }}
        />
        {legendOpen && (
          <PortfolioLegend
            darkMode={darkMode}
            visualLens={visualLens}
            viewMode={viewMode}
            showCostumes={showCostumes}
            onShowCostumesChange={setShowCostumes}
            marketProfile={marketProfile}
            onClose={closeLegend}
          />
        )}
        <div className="sr-only" role="status" aria-atomic="true">
          {searchStatus}
        </div>
        {records.length === 0 && (
          <div
            className="fixed inset-0 z-[55] flex flex-col items-center justify-center"
            onDragOver={event => {
              event.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={event => {
              event.preventDefault();
              setDragOver(false);
              importFile(event.dataTransfer.files[0]);
            }}
          >
            <label
              className="flex cursor-pointer flex-col items-center gap-6"
              onDragOver={event => {
                event.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={event => {
                event.preventDefault();
                setDragOver(false);
                importFile(event.dataTransfer.files[0]);
              }}
            >
              <div
                className="transition-transform duration-200"
                style={{ transform: dragOver ? "scale(1.08)" : "scale(1)" }}
              >
                <PortfolioKittySvg
                  stroke={
                    dragOver ? "#D8AE37" : darkMode ? "#a6c2cc" : "#ff3b3b"
                  }
                  fill={dragOver ? "#D8AE37" : "transparent"}
                  fillOpacity={dragOver ? 0.08 : 0}
                  strokeWidth={dragOver ? 3 : 2}
                  className="h-48 w-48"
                />
              </div>
              <div className="text-center">
                <p
                  className={
                    darkMode
                      ? "font-serif text-2xl text-stone-100"
                      : "font-serif text-2xl text-stone-900"
                  }
                >
                  {dragOver
                    ? "Release to load your portfolio"
                    : "Drop your portfolio.csv here"}
                </p>
                <p
                  className={
                    darkMode
                      ? "mt-2 font-mono text-[10px] tracking-[.12em] text-stone-400"
                      : "mt-2 font-mono text-[10px] tracking-[.12em] text-stone-400"
                  }
                >
                  or click to browse · columns: company · buy_qty · avg_price ·
                  current_price · txn_date
                </p>
              </div>
              <input
                type="file"
                accept=".csv,text/csv"
                className="sr-only"
                onChange={event => importFile(event.target.files?.[0])}
              />
            </label>
            {uploadNotice && (
              <p
                className={
                  uploadNotice.kind === "error"
                    ? darkMode
                      ? "mt-6 font-mono text-[10px] text-[#ff6b6b]"
                      : "mt-6 font-mono text-[10px] text-[#ff3b3b]"
                    : darkMode
                      ? "mt-6 font-mono text-[10px] text-[#4ade80]"
                      : "mt-6 font-mono text-[10px] text-emerald-700"
                }
              >
                {uploadNotice.message}
              </p>
            )}
          </div>
        )}
        {viewMode === "transactions" && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 z-0 overflow-clip"
            style={{ width: fieldWidth, height: virtualCanvasHeight }}
          >
            <div
              ref={gridWorld}
              className="absolute left-0 top-0"
              style={{ width: virtualCanvasWidth, height: virtualCanvasHeight }}
            >
              {pnlTicks.map(tick => {
                const ratio = (tick + pnlBound) / (pnlBound * 2);
                return (
                  <div
                    key={`grid-${tick}`}
                    className={
                      darkMode
                        ? "absolute left-0 right-0 border-t border-[#20353b]/28"
                        : "absolute left-0 right-0 border-t border-[#dbeef8]/34"
                    }
                    style={{
                      top:
                        pnlScaleMargin +
                        (1 - ratio) *
                          (transactionLayoutHeight - pnlScaleMargin * 2),
                    }}
                  />
                );
              })}
              {timeline.months.map((month, index) => (
                <div
                  key={month}
                  className={
                    darkMode
                      ? "absolute bottom-0 top-0 border-l border-[#284149]/42"
                      : "absolute bottom-0 top-0 border-l border-[#edf7ff]/46"
                  }
                  style={{ left: index * transactionStripWidth }}
                />
              ))}
              {elapsedYearGuides.map(guide => {
                const index = timeline.months.indexOf(guide.serial);
                return (
                  <div
                    key={`year-${guide.years}`}
                    className="absolute bottom-0 top-0 w-[3px] bg-[#70b9e8] shadow-[0_0_0_1px_rgba(112,185,232,.14)]"
                    style={{ left: index * transactionStripWidth }}
                  />
                );
              })}
            </div>
          </div>
        )}
        {viewMode === "transactions" && (
          <div
            aria-hidden="true"
            className={
              darkMode
                ? "pointer-events-none fixed left-0 top-0 z-20 h-10 overflow-hidden bg-[#101617]/88 backdrop-blur-[2px]"
                : "pointer-events-none fixed left-0 top-0 z-20 h-10 overflow-hidden bg-white/88 backdrop-blur-[2px]"
            }
            style={{ right: 0 }}
          >
            <div
              ref={datelineWorld}
              className="relative h-full"
              style={{ width: virtualCanvasWidth }}
            >
              {timeline.months.map(
                (month, index) =>
                  index % 3 === 0 && (
                    <span
                      key={`label-${month}`}
                      className={
                        darkMode
                          ? "absolute top-3 hidden font-mono text-[9px] font-medium tracking-[.12em] text-[#a6c2cc] md:block"
                          : "absolute top-3 hidden font-mono text-[9px] font-medium tracking-[.12em] text-[#61869d] md:block"
                      }
                      style={{ left: index * transactionStripWidth + 4 }}
                    >
                      {labelMonth(month, marketProfile)}
                    </span>
                  )
              )}
              {elapsedYearGuides.map(guide => {
                const index = timeline.months.indexOf(guide.serial);
                return (
                  <span
                    key={`year-label-${guide.years}`}
                    className="absolute top-7 font-mono text-[8px] tracking-[.12em] text-[#4096cf]"
                    style={{ left: index * transactionStripWidth + 5 }}
                  >
                    {guide.years}y
                  </span>
                );
              })}
            </div>
          </div>
        )}
        {viewMode === "transactions" && timelinePanOffset < -1 && (
          <button
            type="button"
            title="Drag to see older transactions"
            aria-label="Earlier months. Drag to see older transactions."
            onClick={() => panTimelinePage("earlier")}
            className="fixed left-2 top-1/2 z-40 flex min-h-11 items-center gap-1 rounded-full bg-white/90 px-2 font-mono text-[9px] text-stone-700 opacity-60 shadow-sm transition hover:opacity-100"
          >
            <ChevronLeft aria-hidden="true" size={20} /> older
          </button>
        )}
        {viewMode === "transactions" &&
          timelinePanOffset > minCanvasPanX + 1 && (
            <button
              type="button"
              title="Drag to see newer transactions"
              aria-label="Later months. Drag to see newer transactions."
              onClick={() => panTimelinePage("later")}
              className="fixed top-1/2 z-40 flex min-h-11 items-center gap-1 rounded-full bg-white/90 px-2 font-mono text-[9px] text-stone-700 opacity-60 shadow-sm transition hover:opacity-100"
              style={{ right: 8 }}
            >
              newer <ChevronRight aria-hidden="true" size={20} />
            </button>
          )}
        {records.length > 0 && (
          <search
            className={`fixed bottom-11 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full border px-4 shadow-[0_6px_18px_-12px_rgba(41,37,36,.28)] max-md:bottom-auto max-md:top-[11.5rem] ${!findOpen ? "max-md:hidden" : ""} ${darkMode ? "border-[#607d85] bg-[#142022] text-stone-100" : "border-[#76706a] bg-white text-stone-900"}`}
            style={{ width: "min(420px, calc(100vw - 24px))" }}
          >
            <label htmlFor="holding-search" className="sr-only">
              Find a company
            </label>
            <input
              ref={findInputRef}
              id="holding-search"
              type="search"
              autoComplete="off"
              value={companyQuery}
              onChange={event => setCompanyQuery(event.target.value)}
              onKeyDown={handleSearchKeyDown}
              className="h-11 min-w-0 flex-1 bg-transparent font-mono text-[12px] outline-none placeholder:text-stone-500"
              placeholder="Find a company"
            />
            {searchTerm && (
              <span
                aria-hidden="true"
                className="shrink-0 font-mono text-[12px] tabular-nums text-stone-500"
              >
                {searchMatches.length}
              </span>
            )}
          </search>
        )}
        {viewMode === "holdings" ? (
          <HoldingsField
            ref={holdingsFieldRef}
            points={fieldPoints}
            visualsById={fieldPointsById}
            costumesById={costumeLayersById}
            visualLens={visualLens}
            taxFilter={taxFilter}
            marketProfile={marketProfile}
            darkMode={darkMode}
            showBadges={showPnlBadges}
            showHalos={showHalos}
            showCostumes={showCostumes}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onCloseDetails={closeHoldingDetails}
            searchTerm={searchTerm}
            activeMatchId={searchMatches[safeActiveMatchIndex]?.id}
            isWorldFit={isWorldFit}
            onWorldFitChange={setIsWorldFit}
            frozen={effectiveFrozen}
            reducedMotion={reducedMotion}
          />
        ) : (
          <div
            data-kitty-viewport
            className="relative overflow-clip"
            style={{ width: fieldWidth }}
          >
            <section
              ref={kittyWorld}
              aria-label="Portfolio kitty field"
              data-field-motion={fieldIsMoving ? "active" : "resting"}
              className="relative left-0 top-0 z-10 mx-auto touch-none"
              style={{ width: virtualCanvasWidth, height: virtualCanvasHeight }}
              onWheel={scrollTimeline}
              onPointerDown={event => {
                wakeField();
                beginTimelineDrag(event);
              }}
              onPointerMove={moveTimelineDrag}
              onPointerUp={endTimelineDrag}
              onPointerCancel={endTimelineDrag}
            >
              {visiblePoints.map(entry => {
                const node = nodes.current[entry.point.id];
                if (!node) return null;
                const searchMatch =
                  !searchTerm ||
                  entry.point.company.toLocaleLowerCase().includes(searchTerm);
                const muted =
                  (taxFilter === "highlight" && !entry.point.taxSensitive) ||
                  (focusedCompany !== null &&
                    entry.point.company !== focusedCompany) ||
                  !searchMatch;
                return (
                  <div
                    key={entry.point.id}
                    aria-hidden={
                      searchTerm && !searchMatch ? "true" : undefined
                    }
                    className={
                      muted
                        ? "opacity-20 grayscale-[.32] transition-opacity duration-300"
                        : "transition-opacity duration-300"
                    }
                    style={{ position: "absolute", left: node.x, top: node.y }}
                  >
                    <CatGlyph
                      {...entry}
                      visualLens={visualLens}
                      searchHidden={Boolean(searchTerm && !searchMatch)}
                      searchTerm={searchTerm}
                      searchMatch={searchMatch}
                      showBadges={showPnlBadges}
                      showHalos={showHalos}
                      darkMode={darkMode}
                      costumes={
                        showCostumes
                          ? (costumeLayersById.get(entry.point.id) ?? [])
                          : []
                      }
                      marketProfile={marketProfile}
                      focused={focusedCompany === entry.point.company}
                      frozen={!fieldIsMoving}
                      onHover={() => setHoveredId(entry.point.id)}
                      onLeave={() =>
                        setHoveredId(current =>
                          current === entry.point.id ? null : current
                        )
                      }
                      onClick={() => {
                        setFocusedCompany(current =>
                          current === entry.point.company
                            ? null
                            : entry.point.company
                        );
                        setSelectedId(null);
                        setHoveredId(null);
                      }}
                    />
                  </div>
                );
              })}
            </section>
          </div>
        )}

        {mouseToyActive && (
          <>
            <div
              data-mouse-toy="true"
              aria-hidden="true"
              className="pointer-events-none fixed z-[60] -translate-x-1/2 -translate-y-1/2"
              style={{
                left: mousePosition.x,
                top: mousePosition.y,
                filter: `drop-shadow(0 0 4px ${SHOCKING_PINK})`,
              }}
            >
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke={SHOCKING_PINK}
                strokeWidth="1.15"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5.5 3a3.5 3.5 0 0 1 3.25 4.8a7.017 7.017 0 0 0 -2.424 2.1a3.5 3.5 0 1 1 -.826 -6.9z" />
                <path d="M18.5 3a3.5 3.5 0 1 1 -.826 6.902a7.013 7.013 0 0 0 -2.424 -2.103a3.5 3.5 0 0 1 3.25 -4.799z" />
                <path d="M12 14m-7 0a7 7 0 1 0 14 0a7 7 0 1 0 -14 0" />
              </svg>
            </div>
          </>
        )}
        <AnimatePresence>
          {viewMode === "transactions" &&
            hovered &&
            tooltipNode &&
            !selected && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.16 }}
                className={`pointer-events-none fixed z-30 w-64 rounded-xl border px-4 py-3 backdrop-blur ${overlayTheme.panel}`}
                style={{
                  left: clamp(
                    tooltipNode.x + activeCanvasPanX + 34,
                    12,
                    sceneSize.width - 274
                  ),
                  top: clamp(
                    tooltipNode.y + activeCanvasPanY - window.scrollY - 28,
                    12,
                    sceneSize.height - 184
                  ),
                }}
              >
                <div className="mb-2 flex items-start justify-between gap-2">
                  <p
                    className={`font-serif text-[15px] leading-4 ${overlayTheme.title}`}
                  >
                    {hovered.company}
                  </p>
                  <span className={`font-mono text-[10px] ${hoveredPnlClass}`}>
                    {hovered.pnl > 0 ? "+" : ""}
                    {hovered.pnlPercent.toFixed(1)}%
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-[10px] tabular-nums">
                  <span className="text-stone-400">Date</span>
                  <span className="text-right">
                    {formatTransactionDate(hovered.oldestDate, marketProfile)}
                  </span>
                  <span className="text-stone-400">Qty</span>
                  <span className="text-right">
                    {formatMarketNumber(hovered.qty, marketProfile)}
                  </span>
                  <span className="text-stone-400">Buy price</span>
                  <span className="text-right">
                    {formatPrice(hovered.avgPrice, marketProfile)}
                  </span>
                  <span className="text-stone-400">Current price</span>
                  <span className="text-right">
                    {formatPrice(hovered.currentPrice, marketProfile)}
                  </span>
                  <span className="text-stone-400">Invested</span>
                  <span className="text-right">
                    {formatCurrency(hovered.investedValue, marketProfile)}
                  </span>
                  <span className="text-stone-400">Value</span>
                  <span className="text-right">
                    {formatCurrency(hovered.currentValue, marketProfile)}
                  </span>
                  <span className="text-stone-400">P&amp;L</span>
                  <span className={`text-right ${hoveredPnlClass}`}>
                    {formatCurrency(hovered.pnl, marketProfile)}
                  </span>
                </div>
              </motion.div>
            )}
        </AnimatePresence>

        <PortfolioDrawer
          open={drawerOpen}
          onOpenChange={closeDrawer}
          viewMode={viewMode}
          setViewMode={mode => {
            setViewMode(mode);
            setSelectedId(null);
          }}
          visualLens={visualLens}
          setVisualLens={setVisualLens}
          taxFilter={taxFilter}
          setTaxFilter={filter => {
            setTaxFilter(filter);
            setSelectedId(null);
          }}
          showEtfs={showEtfs}
          setShowEtfs={setShowEtfs}
          darkMode={darkMode}
          etfLotCount={etfLotCount}
          marketId={marketId}
          setMarketId={setMarketId}
          marketProfile={marketProfile}
          frozen={frozen}
          setFrozen={setFrozen}
          reducedMotion={reducedMotion}
          showPnlBadges={showPnlBadges}
          setShowPnlBadges={setShowPnlBadges}
          showHalos={showHalos}
          setShowHalos={setShowHalos}
          showCostumes={showCostumes}
          setShowCostumes={setShowCostumes}
          onImportFile={importFile}
          uploadNotice={uploadNotice}
          hasDates={timeline.hasDates}
          onRestore={() => {
            setUploadNotice(null);
            fetch(PORTFOLIO_CSV_URL)
              .then(parsePortfolioResponse)
              .then(({ records: nextRecords, lastModified }) => {
                localStorage.removeItem(PORTFOLIO_STORAGE_KEY);
                setRecords(nextRecords);
                setDataUpdatedAt(lastModified ?? new Date().toISOString());
                setUploadNotice({
                  kind: "success",
                  message: `${nextRecords.length} lots reloaded from portfolio.csv.`,
                });
                setSelectedId(null);
                setHoveredId(null);
                resetViewport();
              })
              .catch((error: unknown) => {
                setUploadNotice({
                  kind: "error",
                  message:
                    error instanceof Error
                      ? error.message
                      : "Portfolio download failed.",
                });
              });
          }}
          visibleKittyCount={fieldPoints.length}
          loadedLotCount={eligibleRecords.length}
        />
        <MrBungles
          key={`${JSON.stringify(mrBunglesDigest)}${viewMode}${visualLens}`}
          digest={mrBunglesDigest}
          viewMode={viewMode}
          darkMode={darkMode}
          frozen={effectiveFrozen}
          onShowMe={focusMrBunglesTarget}
          onSpeak={() => {
            setSelectedId(null);
            setHoveredId(null);
            setLegendOpen(false);
          }}
        />
      </main>
      <footer className={getPortfolioFooterClassName(darkMode)}>
        <span>
          Data updated{" "}
          {dataUpdatedAt ? formatMarketDate(dataUpdatedAt, marketProfile) : "—"}
        </span>
        <span aria-hidden="true" className={PORTFOLIO_FOOTER_SEPARATOR_CLASS}>
          ·
        </span>
        <Link
          href="/privacy"
          className={
            darkMode
              ? "transition hover:text-stone-200"
              : "transition hover:text-stone-800"
          }
        >
          Privacy
        </Link>
        <span aria-hidden="true" className={PORTFOLIO_FOOTER_SEPARATOR_CLASS}>
          ·
        </span>
        <a
          href="https://thecontrarian.in"
          target="_blank"
          rel="noreferrer"
          className={
            darkMode
              ? "transition hover:text-stone-200"
              : "transition hover:text-stone-800"
          }
        >
          © 2026 Mahesh Shantaram / thecontrarian.in
        </a>
      </footer>
    </>
  );
}
