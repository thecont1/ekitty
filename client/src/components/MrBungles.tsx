import { useCallback, useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import PortfolioKittySvg from "./PortfolioKittySvg";
import { getPortfolioOverlayTheme } from "@/lib/portfolioOverlayTheme";
import { MrBunglesClientError, requestMrBungles } from "@/lib/mrBunglesClient";
import {
  clearMrBunglesSettings,
  loadMrBunglesSettings,
  saveMrBunglesSettings,
  toMrBunglesProviderConfig,
} from "@/lib/mrBunglesSettings";
import {
  MR_BUNGLES_CLIENT_TIMEOUT_MS,
  MR_BUNGLES_ERRORS,
  type MrBunglesDigest,
  type MrBunglesReply,
  type MrBunglesSettings,
} from "@shared/mrBungles";
import type { PortfolioView } from "@/lib/portfolioCostumes";
import MrBunglesSetupDialog from "./MrBunglesSetupDialog";

type MrBunglesProps = {
  digest: MrBunglesDigest | null;
  viewMode: PortfolioView;
  darkMode: boolean;
  frozen: boolean;
  suspended?: boolean;
  onShowMe: (targetId: string) => void;
  onSpeak: () => void;
};

function MrBunglesGlass({ darkMode }: { darkMode: boolean }) {
  const glassId = `mr-bungles-glass-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <PortfolioKittySvg
      stroke={darkMode ? "#b4d0d5" : "#54717a"}
      fill={`url(#${glassId})`}
      fillOpacity={0.65}
      strokeWidth={2.3}
      className="mr-bungles-glass"
    >
      <defs>
        <linearGradient id={glassId} x1="0" y1="0" x2="1" y2="1">
          <stop
            offset="0"
            stopColor={darkMode ? "#d8eff2" : "#eef8f9"}
            stopOpacity=".8"
          />
          <stop offset=".45" stopColor="#9cbcc2" stopOpacity=".18" />
          <stop offset="1" stopColor="#7d9da5" stopOpacity=".55" />
        </linearGradient>
      </defs>
      <g
        fill="none"
        stroke={darkMode ? "#d8eff2" : "#668d98"}
        strokeWidth="1.4"
        opacity=".7"
      >
        <path d="M63 80l22 12 32-16M62 136l19 17m35-18l13 12" />
        <path
          className="mr-bungles-glint"
          d="M57 61q1-15 13-20m-7 90l-3 15"
          strokeWidth="3"
        />
      </g>
      <g fill="#c78ca1" opacity=".7">
        <circle cx="86" cy="42" r="3" />
        <circle cx="94" cy="40" r="2.5" />
        <circle cx="101" cy="42" r="2" />
      </g>
      <g
        data-ornament="glass-halo"
        fill={`url(#${glassId})`}
        stroke={darkMode ? "#d8eff2" : "#668d98"}
        strokeWidth="2"
      >
        <ellipse cx="88" cy="10" rx="29" ry="6" />
        <path d="M65 8q21-5 43 0" fill="none" strokeWidth="1" />
      </g>
      <g
        data-ornament="pink-horns"
        fill="#ff1493"
        stroke="#a91262"
        strokeWidth="1.5"
        strokeLinejoin="round"
      >
        <path d="M58 37Q44 25 49 15Q54 26 68 29Z" />
        <path d="M105 27Q119 20 124 9Q130 23 119 36Z" />
      </g>
    </PortfolioKittySvg>
  );
}

function MrBunglesMirror({ darkMode }: { darkMode: boolean }) {
  const mirrorId = `mr-bungles-mirror-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg
      data-ornament="blue-mirror"
      aria-hidden="true"
      viewBox="0 0 192 192"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <defs>
        <linearGradient id={mirrorId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={darkMode ? "#8bd4ff" : "#d9f3ff"} />
          <stop offset=".32" stopColor="#65b9ef" />
          <stop offset=".56" stopColor={darkMode ? "#236ea8" : "#a9def8"} />
          <stop offset="1" stopColor="#154c82" />
        </linearGradient>
        <linearGradient id={`${mirrorId}-rim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ecf8ff" />
          <stop offset=".45" stopColor="#5793c0" />
          <stop offset=".7" stopColor="#ceeaff" />
          <stop offset="1" stopColor="#275782" />
        </linearGradient>
      </defs>
      <ellipse
        cx="96"
        cy="102"
        rx="65"
        ry="83"
        fill={`url(#${mirrorId})`}
        stroke={`url(#${mirrorId}-rim)`}
        strokeWidth="5"
      />
      <ellipse
        cx="96"
        cy="102"
        rx="59"
        ry="77"
        fill="none"
        stroke="#d7f0ff"
        strokeOpacity=".55"
        strokeWidth="1.5"
      />
      <path
        d="M49 86Q47 47 79 34M50 107l-1 15"
        fill="none"
        stroke="#f1fbff"
        strokeOpacity=".8"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M119 166q18-11 22-31"
        fill="none"
        stroke="#c5eaff"
        strokeOpacity=".7"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function MrBungles({
  digest,
  viewMode,
  darkMode,
  frozen,
  suspended = false,
  onShowMe,
  onSpeak,
}: MrBunglesProps) {
  const theme = getPortfolioOverlayTheme(darkMode);
  const [reply, setReply] = useState<MrBunglesReply | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [ignored, setIgnored] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [settings, setSettings] = useState<MrBunglesSettings | null>(() =>
    typeof window === "undefined"
      ? null
      : loadMrBunglesSettings(window.localStorage)
  );
  const [noticeOpen, setNoticeOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const noticeRef = useRef<HTMLElement | null>(null);
  const suppressNoticeRevealRef = useRef(false);
  const noticeKeyboardRef = useRef(false);
  const noticeHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingAbort = useRef<AbortController | null>(null);
  const pendingTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idleTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mounted = useRef(true);
  const noun = viewMode === "holdings" ? "holding" : "purchase";
  const displayed = busy || reply !== null || error !== null;
  const empty = !digest || digest.targets.length === 0;
  const target =
    reply && digest
      ? digest.targets.find(t => t.id === reply.targetId)
      : undefined;

  const clearNoticeHideTimer = useCallback(() => {
    if (noticeHideTimerRef.current) {
      clearTimeout(noticeHideTimerRef.current);
      noticeHideTimerRef.current = null;
    }
  }, []);

  const hideNotice = useCallback(
    (restoreFocus = true) => {
      clearNoticeHideTimer();
      const restoreFromNotice =
        restoreFocus && noticeRef.current?.contains(document.activeElement);
      setNoticeOpen(false);
      if (restoreFromNotice) {
        suppressNoticeRevealRef.current = true;
        triggerRef.current?.focus({ preventScroll: true });
        suppressNoticeRevealRef.current = false;
      }
    },
    [clearNoticeHideTimer]
  );

  const revealNotice = useCallback(() => {
    setNoticeOpen(true);
  }, []);

  const scheduleNoticeHide = useCallback(() => {
    clearNoticeHideTimer();
    noticeHideTimerRef.current = setTimeout(() => {
      noticeHideTimerRef.current = null;
      const noticeHovered = noticeRef.current?.matches(":hover");
      const triggerHovered = triggerRef.current?.matches(":hover");
      const noticeFocused = noticeRef.current?.contains(document.activeElement);
      const triggerKeyboardFocused =
        noticeKeyboardRef.current &&
        document.activeElement === triggerRef.current;
      if (
        !noticeHovered &&
        !triggerHovered &&
        !noticeFocused &&
        !triggerKeyboardFocused
      )
        hideNotice();
    }, 120);
  }, [clearNoticeHideTimer, hideNotice]);

  const dismiss = useCallback((restoreFocus = true) => {
    pendingAbort.current?.abort();
    pendingAbort.current = null;
    if (pendingTimeout.current) {
      clearTimeout(pendingTimeout.current);
      pendingTimeout.current = null;
    }
    setBusy(false);
    setReply(null);
    setError(null);
    if (restoreFocus) triggerRef.current?.focus({ preventScroll: true });
  }, []);

  const armIdleTimer = useCallback(() => {
    if (idleTimeout.current) clearTimeout(idleTimeout.current);
    idleTimeout.current = setTimeout(() => setIgnored(true), 25_000);
  }, []);

  useEffect(() => {
    mounted.current = true;
    armIdleTimer();
    return () => {
      mounted.current = false;
      if (idleTimeout.current) clearTimeout(idleTimeout.current);
      clearNoticeHideTimer();
      if (pendingTimeout.current) clearTimeout(pendingTimeout.current);
      pendingAbort.current?.abort();
    };
  }, [armIdleTimer, clearNoticeHideTimer]);

  useEffect(() => {
    if (!displayed || suspended) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      dismiss(true);
    };
    const onPointer = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node))
        dismiss(false);
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", onPointer, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onPointer, true);
    };
  }, [displayed, dismiss, suspended]);

  useEffect(() => {
    pendingAbort.current?.abort();
    pendingAbort.current = null;
    if (pendingTimeout.current) {
      clearTimeout(pendingTimeout.current);
      pendingTimeout.current = null;
    }
    setBusy(false);
    setReply(null);
    setError(null);
    setNoticeOpen(false);
  }, [digest]);

  useEffect(() => {
    if (!suspended) return;
    hideNotice(false);
    dismiss(false);
    setSetupOpen(false);
  }, [dismiss, hideNotice, suspended]);

  useEffect(() => {
    if (!noticeOpen || suspended) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      hideNotice();
    };
    const onPointer = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node))
        hideNotice();
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", onPointer, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onPointer, true);
    };
  }, [hideNotice, noticeOpen, suspended]);

  const saveSetup = (
    next: Omit<MrBunglesSettings, "apiKey">,
    apiKey: string
  ) => {
    const stored = { ...next, apiKey: apiKey.trim() };
    setSettings(stored);
    return typeof window !== "undefined"
      ? saveMrBunglesSettings(window.localStorage, stored)
      : false;
  };

  const clearSetup = () => {
    setSettings(null);
    if (typeof window !== "undefined")
      clearMrBunglesSettings(window.localStorage);
  };

  const openSetup = () => {
    if (pendingAbort.current) return;
    hideNotice();
    dismiss(false);
    setSetupOpen(true);
  };

  const ask = (configured: MrBunglesSettings) => {
    setIgnored(false);
    armIdleTimer();
    if (!digest) {
      setReply(null);
      setError("This portfolio cannot form a valid Mr. Bungles digest.");
      return;
    }
    if (!digest.directives.length) {
      setReply(null);
      setError("No visible kitty to point to.");
      return;
    }
    onSpeak();
    const controller = new AbortController();
    pendingAbort.current = controller;
    setBusy(true);
    setError(null);
    setReply(null);
    pendingTimeout.current = setTimeout(() => {
      if (pendingAbort.current !== controller) return;
      controller.abort();
      if (mounted.current) setError(MR_BUNGLES_ERRORS.provider_timeout.message);
    }, MR_BUNGLES_CLIENT_TIMEOUT_MS);
    requestMrBungles(
      digest,
      controller.signal,
      toMrBunglesProviderConfig(configured)
    )
      .then(result => {
        if (!controller.signal.aborted && mounted.current) setReply(result);
      })
      .catch((caught: unknown) => {
        if (
          controller.signal.aborted ||
          (caught instanceof DOMException && caught.name === "AbortError")
        )
          return;
        if (!mounted.current) return;
        setError(
          caught instanceof MrBunglesClientError
            ? caught.message
            : "Mr. Bungles cannot reach its provider. The field still works."
        );
      })
      .finally(() => {
        if (pendingAbort.current !== controller) return;
        pendingAbort.current = null;
        if (pendingTimeout.current) {
          clearTimeout(pendingTimeout.current);
          pendingTimeout.current = null;
        }
        if (mounted.current) setBusy(false);
      });
  };

  const handleAsk = (
    configured: Omit<MrBunglesSettings, "apiKey">,
    apiKey: string
  ) => {
    saveSetup(configured, apiKey);
    setSetupOpen(false);
    ask({ ...configured, apiKey: apiKey.trim() });
  };

  return (
    <div
      ref={rootRef}
      className="mr-bungles"
      data-frozen={frozen}
      data-ignored={ignored && !frozen}
      data-empty={empty}
      onBlurCapture={event => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          hideNotice(Boolean(event.relatedTarget));
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={`Mr. Bungles, the Glass Kitty. Open provider setup to point to one ${noun}.`}
        aria-disabled={busy}
        aria-haspopup="dialog"
        aria-expanded={setupOpen}
        aria-controls="mr-bungles-setup"
        aria-describedby="mr-bungles-privacy-summary"
        title="Mr. Bungles, the Glass Kitty — provider setup and grounded commentary."
        onPointerDown={event => event.stopPropagation()}
        onPointerEnter={event => {
          if (event.pointerType === "mouse" && !displayed) {
            clearNoticeHideTimer();
            noticeKeyboardRef.current = false;
            revealNotice();
          }
        }}
        onPointerLeave={scheduleNoticeHide}
        onFocus={event => {
          noticeKeyboardRef.current =
            event.currentTarget.matches(":focus-visible");
          if (!displayed && !suppressNoticeRevealRef.current) revealNotice();
        }}
        onClick={openSetup}
        className="grid h-20 w-20 place-items-center content-center gap-0.5 rounded-full border-0 bg-transparent shadow-[0_0_30px_18px_rgba(255,255,255,0.88)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] md:h-24 md:w-24 lg:h-32 lg:w-32 dark:shadow-[0_0_30px_18px_rgba(255,255,255,0.32)]"
      >
        <span
          aria-hidden="true"
          className="relative block h-12 w-11 md:h-20 md:w-16 lg:h-[104px] lg:w-[88px]"
        >
          <MrBunglesMirror darkMode={false} />
          <span
            data-art-mirrored="true"
            className="relative block h-full w-full"
            style={{ transform: "scaleX(-1)" }}
          >
            <MrBunglesGlass darkMode={false} />
          </span>
        </span>
        <span
          aria-hidden="true"
          className="rounded-full bg-white/90 px-2 py-0.5 font-mono text-[12px] leading-tight tracking-[.04em] text-stone-700 dark:bg-[#101617]/90 dark:text-stone-300"
        >
          Mr. Bungles
        </span>
      </button>
      <span id="mr-bungles-privacy-summary" className="sr-only">
        Sends a small portfolio digest to the configured AI provider only after
        confirmation.
      </span>
      <aside
        ref={noticeRef}
        id="mr-bungles-privacy-notice"
        data-mr-bungles-notice
        hidden={!noticeOpen}
        aria-label="Mr. Bungles privacy notice"
        onPointerEnter={clearNoticeHideTimer}
        onPointerLeave={scheduleNoticeHide}
        className={`absolute bottom-0 right-full w-[min(264px,calc(100vw-132px))] rounded-md border px-3 py-2 font-mono text-[12px] leading-5 backdrop-blur ${theme.panel}`}
      >
        <div className="flex items-start gap-2">
          <p className="min-w-0 flex-1">
            Mr. Bungles sends a small portfolio digest to the configured AI
            provider only after you confirm. Click him to open provider setup.{" "}
            <a
              href="/privacy"
              className="underline decoration-current underline-offset-2 outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
            >
              Privacy policy
            </a>
          </p>
          <button
            type="button"
            onClick={() => hideNotice()}
            aria-label="Close Mr. Bungles privacy notice"
            className={`grid min-h-11 min-w-11 shrink-0 place-items-center rounded-full ${theme.closeButton}`}
          >
            <X aria-hidden="true" size={14} />
          </button>
        </div>
      </aside>
      <aside
        id="mr-bungles-utterance"
        hidden={!displayed}
        className={`absolute bottom-0 right-[calc(100%+12px)] max-h-[min(60dvh,420px)] w-[min(336px,calc(100vw-132px))] overflow-auto rounded-lg border p-3 backdrop-blur ${theme.panel}`}
      >
        <div className="flex items-start justify-between gap-2">
          <p
            className={`min-w-0 break-words font-mono text-[12px] uppercase tracking-[.14em] ${theme.muted}`}
          >
            Mr. Bungles · {noun}
            {target?.purchaseDate ? ` · ${target.purchaseDate}` : ""}
          </p>
          <button
            type="button"
            aria-label="Dismiss Mr. Bungles"
            onClick={() => dismiss(true)}
            className={`grid min-h-11 min-w-11 shrink-0 place-items-center rounded-full transition ${theme.closeButton}`}
          >
            <X aria-hidden="true" size={14} />
          </button>
        </div>
        <div>
          {busy && (
            <p className={`font-mono text-[12px] ${theme.muted}`}>
              Mr. Bungles is looking.
            </p>
          )}
          {!busy && error && (
            <p
              className={`break-words font-mono text-[12px] leading-4 ${theme.value}`}
            >
              {error}
            </p>
          )}
          {!busy && reply && (
            <p
              className={`min-w-0 break-words font-serif text-base leading-[1.45] ${theme.title}`}
            >
              {reply.utterance}
            </p>
          )}
        </div>
        {!busy && reply && target && (
          <button
            type="button"
            aria-label={`Show me — the ${noun} kitty Mr. Bungles named`}
            className={`mt-2 min-h-11 rounded-md px-3 font-mono text-[12px] font-semibold tracking-[.08em] transition ${theme.closeButton}`}
            onClick={() => {
              const targetId = reply.targetId;
              dismiss(false);
              onShowMe(targetId);
            }}
          >
            Show me
          </button>
        )}
      </aside>
      <div
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {busy ? "Mr. Bungles is looking." : (error ?? reply?.utterance ?? "")}
      </div>
      <MrBunglesSetupDialog
        open={setupOpen}
        darkMode={darkMode}
        settings={settings}
        apiKey={settings?.apiKey ?? ""}
        canAsk={Boolean(digest?.directives.length)}
        onClose={() => setSetupOpen(false)}
        onSave={saveSetup}
        onClear={clearSetup}
        onAsk={handleAsk}
      />
    </div>
  );
}
