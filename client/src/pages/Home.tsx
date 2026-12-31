/**
 * Inkfield Menagerie: a full-bleed white portfolio chart in which the supplied
 * ekitty line icon is the data mark; colour, scale, placement, and badges are data.
 */

import PortfolioKittySvg from "@/components/PortfolioKittySvg";
import PortfolioField, {
  type PortfolioFieldHandle,
} from "@/components/PortfolioField";
import PortfolioFieldControls from "@/components/PortfolioFieldControls";
import PortfolioDrawer from "@/components/PortfolioDrawer";
import PortfolioHeader from "@/components/PortfolioHeader";
import PortfolioLegend from "@/components/PortfolioLegend";
import { usePortfolioStats } from "@/hooks/usePortfolioStats";
import {
  asHoldingPoints,
  asTransactionPoints,
  parsePortfolioCsv,
  type PortfolioLot,
} from "@/lib/portfolio";
import { deriveHoldingVisuals, type VisualLens } from "@/lib/portfolioVisuals";
import {
  closeTopOverlay,
  readShowHalos,
  writeShowHalos,
} from "@/lib/portfolioOverlays";
import {
  COSTUME_LEGEND,
  COSTUME_ORDER,
  deriveCostumeStates,
  type CostumeId,
} from "@/lib/portfolioCostumes";
import { buildMrBunglesDigest } from "@/lib/mrBunglesDigest";
import {
  clearMrBunglesSettings,
  loadMrBunglesSettings,
  saveMrBunglesSettings,
} from "@/lib/mrBunglesSettings";
import type { MrBunglesSettings } from "@shared/mrBungles";
import {
  getMarketProfile,
  type MarketProfile,
  type MarketProfileId,
} from "@shared/marketProfiles";
import MrBungles from "@/components/MrBungles";
import { loadDemoPortfolio } from "@/lib/portfolioLoader";
import { shouldShowOpeningGuide, writeOpeningGuideSeen } from "@/lib/uiState";
import {
  getPortfolioOpening,
  matchesGuidedQuestion,
  type GuidedQuestionId,
} from "@/lib/portfolioOpening";
import type { PortfolioPictureScope } from "@/lib/exportPortfolioPicture";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { toast } from "sonner";

type ViewMode = "holdings" | "transactions";
type TaxFilter = "all" | "highlight" | "isolate";

const PORTFOLIO_CSV_URL = "/data/portfolio.csv";
const PORTFOLIO_META_URL = "/data/portfolio-meta.json";
const PORTFOLIO_IMPORT_KEY = "ekitty-portfolio-import-v1";
const PORTFOLIO_STORAGE_KEY = "ekitty-portfolio-csv";
const PORTFOLIO_IMPORT_DATE_KEY = "ekitty-portfolio-imported-at-v1";
const BADGES_STORAGE_KEY = "ekitty-show-pnl-badges-v1";
const COSTUMES_STORAGE_KEY = "ekitty-show-costumes-v1";
const MARKET_STORAGE_KEY = "ekitty-market-v1";
const SHOCKING_PINK = "#ff1493";

type StoredPortfolioImport = {
  csv: string;
  importedAt: string | null;
};

function isStoredPortfolioImport(
  value: unknown
): value is StoredPortfolioImport {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.csv === "string" &&
    (typeof candidate.importedAt === "string" || candidate.importedAt === null)
  );
}

function readStoredPortfolioImport(
  storage: Storage
): StoredPortfolioImport | null {
  try {
    const stored = storage.getItem(PORTFOLIO_IMPORT_KEY);
    if (stored) {
      try {
        const parsed: unknown = JSON.parse(stored);
        if (isStoredPortfolioImport(parsed)) return parsed;
      } catch {
        // Fall through to the legacy pair when the atomic entry is malformed.
      }
    }
    const csv = storage.getItem(PORTFOLIO_STORAGE_KEY);
    return csv
      ? {
          csv,
          importedAt: storage.getItem(PORTFOLIO_IMPORT_DATE_KEY),
        }
      : null;
  } catch {
    return null;
  }
}

export default function Home() {
  const [records, setRecords] = useState<PortfolioLot[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>("holdings");
  const [visualLens, setVisualLens] = useState<VisualLens>("portfolio-impact");
  const [taxFilter, setTaxFilter] = useState<TaxFilter>("all");
  const [showEtfs, setShowEtfs] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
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
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mrBunglesSettings, setMrBunglesSettings] =
    useState<MrBunglesSettings | null>(() =>
      typeof window === "undefined"
        ? null
        : loadMrBunglesSettings(window.localStorage)
    );
  const [mrBunglesProviderDirty, setMrBunglesProviderDirty] =
    useState(false);
  const [legendOpen, setLegendOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusedCompany, setFocusedCompany] = useState<string | null>(null);
  const [companyQuery, setCompanyQuery] = useState("");
  const [findOpen, setFindOpen] = useState(false);
  const [headerBottom, setHeaderBottom] = useState(104);
  const [activeMatchIndex, setActiveMatchIndex] = useState(0);
  const [searchStatus, setSearchStatus] = useState("");
  const [viewStatus, setViewStatus] = useState({ text: "", sequence: 0 });
  const [uploadNotice, setUploadNotice] = useState<{
    kind: "error" | "success";
    message: string;
  } | null>(null);
  const [pictureBusy, setPictureBusy] = useState(false);
  const [pictureIncludeLabels, setPictureIncludeLabels] = useState(false);
  const [pictureNotice, setPictureNotice] = useState<{
    kind: "error" | "success";
    message: string;
  } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [isWorldFit, setIsWorldFit] = useState(false);
  const [mousePosition, setMousePosition] = useState({
    x: 0,
    y: 0,
    visible: false,
  });
  const [dataSource, setDataSource] = useState<"demo" | "imported" | null>(
    null
  );
  const [pricesAsOf, setPricesAsOf] = useState<string | null>(null);
  const [importedAt, setImportedAt] = useState<string | null>(null);
  const [guidedQuestion, setGuidedQuestion] = useState<GuidedQuestionId | null>(
    null
  );
  const [activeCostumes, setActiveCostumes] = useState<CostumeId[]>([]);
  const [guideVisible, setGuideVisible] = useState(() =>
    shouldShowOpeningGuide(window.localStorage)
  );
  const filterPreviousFitRef = useRef(false);
  const litterboxRef = useRef<HTMLButtonElement | null>(null);
  const drawerInvokerRef = useRef<HTMLElement | null>(null);
  const helpButtonRef = useRef<HTMLButtonElement | null>(null);
  const findButtonRef = useRef<HTMLButtonElement | null>(null);
  const findInputRef = useRef<HTMLInputElement | null>(null);
  const fieldRef = useRef<PortfolioFieldHandle | null>(null);
  const pictureBusyRef = useRef(false);
  const searchStatusTimer = useRef<number | null>(null);
  const viewStatusSequence = useRef(0);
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

  useEffect(() => {
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", darkMode ? "#101617" : "#ffffff");
  }, [darkMode]);

  const closeHoldingDetails = useCallback(() => {
    const id = selectedId;
    const detailsId =
      viewMode === "transactions" ? "transaction-details" : "holding-details";
    const closingPanel = document.getElementById(detailsId);
    setSelectedId(null);
    if (id)
      requestAnimationFrame(() => {
        const active = document.activeElement;
        const focusInClosingPanel =
          active === closingPanel ||
          (closingPanel instanceof Node && closingPanel.contains(active));
        if (
          active !== document.body &&
          active !== document.documentElement &&
          !focusInClosingPanel
        )
          return;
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
  }, [selectedId, viewMode]);

  const closeLegend = useCallback(() => {
    setLegendOpen(false);
    requestAnimationFrame(() =>
      helpButtonRef.current?.focus({ preventScroll: true })
    );
  }, []);

  const openDrawer = useCallback(() => {
    setMrBunglesProviderDirty(false);
    drawerInvokerRef.current =
      litterboxRef.current ??
      (document.activeElement instanceof HTMLElement &&
      document.activeElement !== document.body
        ? document.activeElement
        : null);
    setDrawerOpen(true);
  }, []);

  const closeDrawer = useCallback(() => {
    if (
      mrBunglesProviderDirty &&
      !window.confirm("Discard unsaved provider setup changes?")
    )
      return;
    setMrBunglesProviderDirty(false);
    setDrawerOpen(false);
    requestAnimationFrame(() =>
      (drawerInvokerRef.current ?? litterboxRef.current)?.focus({
        preventScroll: true,
      })
    );
  }, [mrBunglesProviderDirty]);

  const saveMrBunglesProvider = useCallback(
    (next: Omit<MrBunglesSettings, "apiKey">, apiKey: string) => {
      const stored = { ...next, apiKey: apiKey.trim() };
      setMrBunglesSettings(stored);
      return saveMrBunglesSettings(window.localStorage, stored);
    },
    []
  );

  const clearMrBunglesProvider = useCallback(() => {
    setMrBunglesSettings(null);
    return clearMrBunglesSettings(window.localStorage);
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
        { drawerOpen, legendOpen, selectedId, focusedCompany },
        {
          closeDrawer,
          closeLegend,
          closeSelected: closeHoldingDetails,
          closeCompanyFocus: () => {
            setFocusedCompany(null);
            requestAnimationFrame(() =>
              document
                .querySelector<HTMLElement>("[data-kitty-viewport]")
                ?.focus({ preventScroll: true })
            );
          },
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
    focusedCompany,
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
  const opening = useMemo(
    () => getPortfolioOpening(points, marketProfile),
    [points, marketProfile]
  );
  const changeViewMode = useCallback(
    (mode: ViewMode) => {
      setViewMode(mode);
      setSelectedId(null);
      const nextPoints =
        mode === "holdings"
          ? asHoldingPoints(eligibleRecords, marketProfile)
          : transactionPoints;
      const nextOpening = getPortfolioOpening(nextPoints, marketProfile);
      const noun = nextPoints.length === 1 ? "kitty" : "kitties";
      setViewStatus({
        text: `${mode === "holdings" ? "Holdings" : "Transactions"} view. ${nextPoints.length} ${noun}. ${nextOpening.gainCount} in the green.`,
        sequence: ++viewStatusSequence.current,
      });
    },
    [eligibleRecords, marketProfile, transactionPoints]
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
  const costumeOptions = useMemo(() => {
    const counts = new Map<CostumeId, number>();
    costumeLayersById.forEach(layers => {
      layers.forEach(id => counts.set(id, (counts.get(id) ?? 0) + 1));
    });
    return COSTUME_ORDER.filter(
      id => COSTUME_LEGEND[id][viewMode] != null
    ).map(id => ({
      id,
      label: COSTUME_LEGEND[id].label,
      count: counts.get(id) ?? 0,
      present: (counts.get(id) ?? 0) > 0,
      description: COSTUME_LEGEND[id][viewMode],
    }));
  }, [costumeLayersById, viewMode]);
  const presentCostumes = useMemo(() => {
    const set = new Set<CostumeId>();
    costumeLayersById.forEach(layers => layers.forEach(id => set.add(id)));
    return set;
  }, [costumeLayersById]);
  const filterStatus = useMemo(() => {
    const activeQuestion = opening.questions.find(
      question => question.id === guidedQuestion
    );
    if (!activeQuestion && activeCostumes.length === 0)
      return `Showing all ${points.length} kitties.`;
    const matchingCount = points.filter(point => {
      const questionMatch =
        !activeQuestion || matchesGuidedQuestion(point, activeQuestion.id);
      const costumeMatch =
        activeCostumes.length === 0 ||
        activeCostumes.some(id =>
          costumeLayersById.get(point.id)?.includes(id)
        );
      return questionMatch && costumeMatch;
    }).length;
    const labels = [
      activeQuestion?.label,
      ...activeCostumes.map(id => COSTUME_LEGEND[id].label),
    ].filter((label): label is string => Boolean(label));
    return `${labels.join(" + ")} · ${matchingCount} of ${points.length} kitties highlighted; all remain in the field.`;
  }, [
    activeCostumes,
    costumeLayersById,
    guidedQuestion,
    opening.questions,
    points,
  ]);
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
  const fieldPoints = useMemo(() => filteredPoints, [filteredPoints]);
  const preparedFieldPoints = useMemo(
    () => deriveHoldingVisuals(fieldPoints, visualLens),
    [fieldPoints, visualLens]
  );
  const fieldPointsById = useMemo(
    () => new Map(preparedFieldPoints.map(point => [point.id, point])),
    [preparedFieldPoints]
  );
  const focusMrBunglesTarget = useCallback(
    (id: string) => {
      if (!fieldPointsById.has(id)) return;
      setFocusedCompany(null);
      setSelectedId(id);
      setLegendOpen(false);
      setIsWorldFit(false);
      fieldRef.current?.focusCat(id);
    },
    [fieldPointsById]
  );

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
    if (!searchTerm || !searchMatches.length) return;
    const frame = requestAnimationFrame(() =>
      fieldRef.current?.focusCat(searchMatches[0].id)
    );
    return () => cancelAnimationFrame(frame);
  }, [searchTerm, searchMatches]);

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
    if (event.key !== "Enter" || !searchMatches.length) return;
    event.preventDefault();
    if (searchStatusTimer.current)
      window.clearTimeout(searchStatusTimer.current);
    searchStatusTimer.current = null;
    const nextIndex = (safeActiveMatchIndex + 1) % searchMatches.length;
    const match = searchMatches[nextIndex];
    setActiveMatchIndex(nextIndex);
    fieldRef.current?.focusCat(match.id);
    setSearchStatus(
      `Match ${nextIndex + 1} of ${searchMatches.length}: ${match.company}.`
    );
  };
  const resetViewport = useCallback(() => {
    setFocusedCompany(null);
    setCompanyQuery("");
    setTaxFilter("all");
    setSelectedId(null);
    setFrozen(false);
    setFindOpen(false);
    setGuidedQuestion(null);
    setActiveCostumes([]);
    setIsWorldFit(false);
    requestAnimationFrame(() => fieldRef.current?.start());
  }, []);

  const toggleWorldFit = useCallback(() => {
    fieldRef.current?.toggleSeeAll();
  }, []);

  const toggleGuidedQuestion = useCallback(
    (question: GuidedQuestionId) => {
      const nextQuestion = guidedQuestion === question ? null : question;
      const hadFilters = guidedQuestion !== null || activeCostumes.length > 0;
      const willHaveFilters =
        nextQuestion !== null || activeCostumes.length > 0;
      if (!hadFilters && willHaveFilters)
        filterPreviousFitRef.current = isWorldFit;
      setGuidedQuestion(nextQuestion);
      if (nextQuestion) {
        setCompanyQuery("");
        setTaxFilter("all");
        setSelectedId(null);
        setFocusedCompany(null);
      }
      if (willHaveFilters) setIsWorldFit(true);
      else fieldRef.current?.restoreSeeAll(filterPreviousFitRef.current);
    },
    [activeCostumes.length, guidedQuestion, isWorldFit]
  );

  const toggleCostumeFilter = useCallback(
    (id: CostumeId) => {
      const nextCostumes = activeCostumes.includes(id)
        ? activeCostumes.filter(costume => costume !== id)
        : [...activeCostumes, id];
      const hadFilters = guidedQuestion !== null || activeCostumes.length > 0;
      const willHaveFilters =
        guidedQuestion !== null || nextCostumes.length > 0;
      if (!hadFilters && willHaveFilters)
        filterPreviousFitRef.current = isWorldFit;
      setActiveCostumes(nextCostumes);
      if (willHaveFilters) {
        setCompanyQuery("");
        setTaxFilter("all");
        setSelectedId(null);
        setFocusedCompany(null);
        setIsWorldFit(true);
      } else {
        fieldRef.current?.restoreSeeAll(filterPreviousFitRef.current);
      }
    },
    [activeCostumes, guidedQuestion, isWorldFit]
  );

  useEffect(() => {
    setSelectedId(null);
    setFocusedCompany(null);
    setGuidedQuestion(null);
    setActiveCostumes([]);
    setIsWorldFit(false);
  }, [showEtfs, viewMode]);

  useEffect(() => {
    if (!showCostumes) setActiveCostumes([]);
  }, [showCostumes]);

  const loadPortfolioCsv = useCallback(async () => {
    try {
      const stored = readStoredPortfolioImport(window.localStorage);
      if (stored) {
        const parsed = parsePortfolioCsv(stored.csv);
        if (parsed.records.length) {
          setRecords(parsed.records);
          setDataSource("imported");
          setImportedAt(stored.importedAt);
          setPricesAsOf(null);
          return;
        }
      }
    } catch {
      // Storage can be blocked; the demo portfolio still loads normally.
    }

    try {
      const { records: nextRecords, pricesAsOf: nextPricesAsOf } =
        await loadDemoPortfolio(PORTFOLIO_CSV_URL, PORTFOLIO_META_URL);
      setRecords(nextRecords);
      setDataSource("demo");
      setPricesAsOf(nextPricesAsOf);
      setImportedAt(null);
      setUploadNotice(null);
    } catch (error: unknown) {
      setUploadNotice({
        kind: "error",
        message:
          error instanceof Error ? error.message : "Portfolio download failed.",
      });
    }
  }, []);

  useEffect(() => {
    loadPortfolioCsv();
  }, [loadPortfolioCsv]);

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

  const importFile = useCallback((file?: File) => {
    if (!file) return;
    const invoker =
      document.activeElement instanceof HTMLElement &&
      document.activeElement !== document.body
        ? document.activeElement
        : null;
    setUploadNotice(null);
    file
      .text()
      .then(text => {
        const parsed = parsePortfolioCsv(text);
        if (parsed.error) {
          setUploadNotice({ kind: "error", message: parsed.error });
          return;
        }
        const savedAt = new Date().toISOString();
        let savedLocally = true;
        try {
          window.localStorage.setItem(
            PORTFOLIO_IMPORT_KEY,
            JSON.stringify({ csv: text, importedAt: savedAt })
          );
        } catch {
          savedLocally = false;
        }
        if (savedLocally) {
          try {
            window.localStorage.removeItem(PORTFOLIO_STORAGE_KEY);
            window.localStorage.removeItem(PORTFOLIO_IMPORT_DATE_KEY);
          } catch {
            // The atomic entry is already persisted; legacy cleanup is optional.
          }
        }
        setRecords(parsed.records);
        setDataSource("imported");
        setImportedAt(savedAt);
        setPricesAsOf(null);
        setUploadNotice({
          kind: "success",
          message: savedLocally
            ? `${parsed.records.length} lots loaded. Your portfolio; price date not supplied. Saved in this browser.`
            : `${parsed.records.length} lots loaded. Your portfolio; price date not supplied. Browser storage is unavailable, so this import lasts only for this visit.`,
        });
        setSelectedId(null);
        setFocusedCompany(null);
        setTaxFilter("all");
        setGuidedQuestion(null);
        setActiveCostumes([]);
        if (!invoker?.isConnected) {
          window.setTimeout(() => {
            document
              .querySelector<HTMLElement>("[data-kitty-viewport]")
              ?.focus({ preventScroll: true });
          }, 0);
        }
      })
      .catch(() => {
        setUploadNotice({
          kind: "error",
          message: "The portfolio file could not be read.",
        });
      });
  }, []);

  const savePicture = useCallback(
    async (scope: PortfolioPictureScope) => {
      if (pictureBusyRef.current) return;
      const invoker =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      pictureBusyRef.current = true;
      setPictureBusy(true);
      setPictureNotice(null);
      try {
        const blob = await fieldRef.current?.exportPicture({
          scope,
          includeLabels: pictureIncludeLabels,
        });
        if (!blob) throw new Error("The field is not ready to export yet.");
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = `ekitty-${viewMode}-${scope}.png`;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
        setPictureNotice({
          kind: "success",
          message: `${scope === "view" ? "Current view" : "Whole field"} picture download started.`,
        });
      } catch (error: unknown) {
        setPictureNotice({
          kind: "error",
          message:
            error instanceof Error
              ? error.message
              : "The picture could not be saved.",
        });
      } finally {
        pictureBusyRef.current = false;
        setPictureBusy(false);
        if (invoker?.isConnected) invoker.focus({ preventScroll: true });
      }
    },
    [pictureIncludeLabels, viewMode]
  );

  const mouseToyActive = mousePosition.visible && !reducedMotion && !drawerOpen;

  useEffect(() => {
    const onBlur = () =>
      setMousePosition(current => ({ ...current, visible: false }));
    window.addEventListener("blur", onBlur);
    return () => window.removeEventListener("blur", onBlur);
  }, []);

  return (
    <>
      <a
        href="#after-kitty-field"
        onClick={event => {
          const target = document.getElementById("after-kitty-field");
          if (!target) return;
          event.preventDefault();
          target.focus({ preventScroll: true });
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-lg focus:bg-stone-900 focus:px-4 focus:py-3 focus:text-sm focus:text-white focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-[var(--focus-ring)] dark:focus:bg-stone-100 dark:focus:text-stone-900"
      >
        Skip past kitty field
      </a>
      <PortfolioHeader
        stats={portfolioStats}
        headline={opening.headline}
        gainCount={opening.gainCount}
        hasPortfolio={records.length > 0}
        darkMode={darkMode}
        marketProfile={marketProfile}
        viewMode={viewMode}
        onViewModeChange={changeViewMode}
        dataSource={dataSource}
        pricesAsOf={pricesAsOf}
        importedAt={importedAt}
        questions={opening.questions}
        activeQuestion={guidedQuestion}
        onQuestionToggle={toggleGuidedQuestion}
        costumeOptions={showCostumes ? costumeOptions : []}
        activeCostumes={activeCostumes}
        onCostumeToggle={toggleCostumeFilter}
        filterStatus={filterStatus}
        guideVisible={guideVisible}
        onDismissGuide={() => {
          setGuideVisible(false);
          writeOpeningGuideSeen(window.localStorage);
          requestAnimationFrame(() =>
            document
              .getElementById("portfolio-headline")
              ?.focus({ preventScroll: true })
          );
        }}
        onFind={toggleFind}
        findOpen={findOpen}
        findButtonRef={findButtonRef}
        inert={drawerOpen}
      />
      <main
        inert={drawerOpen}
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
            presentCostumes={presentCostumes}
            onClose={closeLegend}
          />
        )}
        <div className="sr-only" role="status" aria-atomic="true">
          {searchStatus}
        </div>
        <div className="sr-only" role="status" aria-atomic="true">
          {viewStatus.text}
          {viewStatus.sequence % 2 === 1 ? "\u00a0" : ""}
        </div>
        <div className="sr-only" role="status" aria-atomic="true">
          {uploadNotice?.message ?? ""}
        </div>
        <div className="sr-only" role="status" aria-atomic="true">
          {filterStatus}
        </div>
        <div className="sr-only" role="status" aria-atomic="true">
          {pictureNotice?.message ?? ""}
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
              className="flex cursor-pointer flex-col items-center gap-6 rounded-2xl focus-within:outline-solid focus-within:outline-2 focus-within:outline-offset-8 focus-within:outline-[var(--focus-ring)]"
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
                      ? "mt-2 font-mono text-[12px] tracking-[.12em] text-stone-300"
                      : "mt-2 font-mono text-[12px] tracking-[.12em] text-stone-600"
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
                      ? "mt-6 font-mono text-[12px] text-[#ff6b6b]"
                      : "mt-6 font-mono text-[12px] text-[#c52222]"
                    : darkMode
                      ? "mt-6 font-mono text-[12px] text-[#4ade80]"
                      : "mt-6 font-mono text-[12px] text-emerald-700"
                }
              >
                {uploadNotice.message}
              </p>
            )}
          </div>
        )}
        {records.length > 0 && (
          <search
            className={`fixed bottom-11 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full border px-4 shadow-[0_6px_18px_-12px_rgba(41,37,36,.28)] max-md:bottom-auto max-md:top-[var(--search-top)] ${!findOpen ? "max-md:hidden" : ""} ${darkMode ? "border-[#607d85] bg-[#142022] text-stone-100" : "border-[#76706a] bg-white text-stone-900"}`}
            style={
              {
                width: "min(420px, calc(100vw - 24px))",
                "--search-top": `${headerBottom + 12}px`,
              } as CSSProperties
            }
          >
            <label htmlFor="holding-search" className="sr-only">
              Look what the cat brought in
            </label>
            <input
              ref={findInputRef}
              id="holding-search"
              type="search"
              name="company"
              autoComplete="off"
              value={companyQuery}
              onChange={event => setCompanyQuery(event.target.value)}
              onKeyDown={handleSearchKeyDown}
              className="h-11 min-w-0 flex-1 bg-transparent font-mono text-[12px] outline-none placeholder:text-stone-600 dark:placeholder:text-stone-400"
              placeholder="Look what the cat brought in"
            />
            {searchTerm && (
              <span
                aria-hidden="true"
                className="shrink-0 font-mono text-[12px] tabular-nums text-stone-700 dark:text-stone-300"
              >
                {searchMatches.length}
              </span>
            )}
          </search>
        )}
        <PortfolioField
          ref={fieldRef}
          mode={viewMode}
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
          focusedCompany={focusedCompany}
          onToggleCompany={company =>
            setFocusedCompany(current => (current === company ? null : company))
          }
          onClearCompany={() => setFocusedCompany(null)}
          searchTerm={searchTerm}
          activeMatchId={searchMatches[safeActiveMatchIndex]?.id}
          guidedQuestion={guidedQuestion}
          activeCostumes={activeCostumes}
          isWorldFit={isWorldFit}
          onWorldFitChange={setIsWorldFit}
          frozen={effectiveFrozen}
          reducedMotion={reducedMotion}
        />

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

        <PortfolioDrawer
          open={drawerOpen}
          onOpenChange={closeDrawer}
          viewMode={viewMode}
          setViewMode={changeViewMode}
          visualLens={visualLens}
          setVisualLens={setVisualLens}
          taxFilter={taxFilter}
          setTaxFilter={filter => {
            setTaxFilter(filter);
            setSelectedId(null);
            setGuidedQuestion(null);
            setActiveCostumes([]);
          }}
          showEtfs={showEtfs}
          setShowEtfs={setShowEtfs}
          darkMode={darkMode}
          etfLotCount={etfLotCount}
          marketId={marketId}
          setMarketId={id => {
            setMarketId(id);
            setGuidedQuestion(null);
            setActiveCostumes([]);
          }}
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
          onSavePicture={savePicture}
          pictureBusy={pictureBusy}
          pictureNotice={pictureNotice}
          pictureIncludeLabels={pictureIncludeLabels}
          setPictureIncludeLabels={setPictureIncludeLabels}
          hasDates={transactionPoints.some(point => Boolean(point.oldestDate))}
          onRestore={() => {
            setUploadNotice(null);
            loadDemoPortfolio(PORTFOLIO_CSV_URL, PORTFOLIO_META_URL)
              .then(({ records: nextRecords, pricesAsOf: nextPricesAsOf }) => {
                try {
                  window.localStorage.removeItem(PORTFOLIO_IMPORT_KEY);
                  window.localStorage.removeItem(PORTFOLIO_STORAGE_KEY);
                  window.localStorage.removeItem(PORTFOLIO_IMPORT_DATE_KEY);
                } catch {
                  // The demo still loads when browser storage is blocked.
                }
                setRecords(nextRecords);
                setDataSource("demo");
                setPricesAsOf(nextPricesAsOf);
                setImportedAt(null);
                setUploadNotice({
                  kind: "success",
                  message: `${nextRecords.length} lots reloaded from portfolio.csv.`,
                });
                setSelectedId(null);
                setFocusedCompany(null);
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
          mrBunglesSettings={mrBunglesSettings}
          onSaveMrBunglesSettings={saveMrBunglesProvider}
          onClearMrBunglesSettings={clearMrBunglesProvider}
          onMrBunglesSettingsDirtyChange={setMrBunglesProviderDirty}
        />
        <MrBungles
          digest={mrBunglesDigest}
          viewMode={viewMode}
          darkMode={darkMode}
          frozen={effectiveFrozen}
          suspended={drawerOpen || legendOpen || Boolean(selectedId)}
          settings={mrBunglesSettings}
          onShowMe={focusMrBunglesTarget}
          onSpeak={() => {
            setSelectedId(null);
            setFocusedCompany(null);
            setLegendOpen(false);
          }}
        />
      </main>
    </>
  );
}
