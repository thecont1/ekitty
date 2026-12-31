import flagIcon from "@/assets/checkered-flag.svg";
import broomIcon from "@/assets/broom.svg";
import darkModeIcon from "@/assets/dark_and_cool.png";
import portfolioHelpIcon from "@/assets/portfolio-help.png";
import litterBoxIcon from "@/assets/cat-litter-box.svg";
import type { RefObject } from "react";

type PortfolioFieldControlsProps = {
  darkMode: boolean;
  drawerOpen: boolean;
  isWorldFit: boolean;
  legendOpen: boolean;
  litterboxRef: RefObject<HTMLButtonElement | null>;
  helpButtonRef: RefObject<HTMLButtonElement | null>;
  onToggleDrawer: () => void;
  onStart: () => void;
  onToggleSeeAll: () => void;
  onToggleTheme: () => void;
  onToggleHelp: () => void;
};

export default function PortfolioFieldControls({
  darkMode,
  drawerOpen,
  isWorldFit,
  legendOpen,
  litterboxRef,
  helpButtonRef,
  onToggleDrawer,
  onStart,
  onToggleSeeAll,
  onToggleTheme,
  onToggleHelp,
}: PortfolioFieldControlsProps) {
  const buttonClass = "field-control-button";
  const iconClass = (invert = true) =>
    `h-7 w-7 object-contain ${invert && darkMode ? "invert" : ""}`;

  return (
    <div
      role="group"
      id="ekitty-field-controls"
      aria-label="Field controls"
      className={`field-controls ${
        darkMode
          ? "border-[#607d85] bg-[#101617] text-stone-100"
          : "border-[#76706a] bg-[#faf9f5] text-stone-900"
      }`}
    >
      <button
        ref={litterboxRef}
        type="button"
        aria-expanded={drawerOpen}
        aria-controls={drawerOpen ? "portfolio-controls-pane" : undefined}
        onClick={onToggleDrawer}
        className={buttonClass}
      >
        <img
          src={litterBoxIcon}
          alt=""
          width="28"
          height="28"
          className={iconClass()}
        />
        <span>Settings</span>
      </button>
      <button
        type="button"
        aria-label="Start. Clear search and tax filters and return to the opening position."
        onClick={onStart}
        className={buttonClass}
      >
        <img
          src={flagIcon}
          alt=""
          width="28"
          height="28"
          className={iconClass()}
        />
        <span>Start</span>
      </button>
      <button
        type="button"
        aria-pressed={isWorldFit}
        onClick={onToggleSeeAll}
        className={buttonClass}
      >
        <img
          src={broomIcon}
          alt=""
          width="28"
          height="28"
          className={iconClass()}
        />
        <span>See all</span>
      </button>
      <button
        type="button"
        aria-label={darkMode ? "Switch to light theme" : "Switch to dark theme"}
        onClick={onToggleTheme}
        className={buttonClass}
      >
        <img
          src={darkModeIcon}
          alt=""
          width="28"
          height="28"
          className={iconClass()}
        />
        <span>{darkMode ? "Light" : "Dark"}</span>
      </button>
      <button
        ref={helpButtonRef}
        type="button"
        aria-expanded={legendOpen}
        onClick={onToggleHelp}
        className={buttonClass}
      >
        <img
          src={portfolioHelpIcon}
          alt=""
          width="28"
          height="28"
          className={iconClass()}
        />
        <span>Help</span>
      </button>
    </div>
  );
}
