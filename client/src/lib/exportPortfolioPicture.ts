import type { MarketProfile } from "@shared/marketProfiles";
import { formatKittyReturn } from "./kittyLabels";
import type { PortfolioPoint } from "./portfolio";
import {
  getKittyEmphasis,
  getKittyPigment,
  type DerivedHolding,
} from "./portfolioVisuals";

export type PortfolioPictureScope = "view" | "field";

export type PortfolioPictureLayout = {
  width: number;
  height: number;
  cats: Array<{ id: string; x: number; y: number; size: number }>;
};

export type PortfolioPictureInput = {
  scope: PortfolioPictureScope;
  includeLabels?: boolean;
};

export type PortfolioPictureOptions = PortfolioPictureInput & {
  darkMode?: boolean;
  marketProfile: MarketProfile;
  showHalos?: boolean;
  visualsById?: Map<string, DerivedHolding>;
};

export function formatPortfolioPictureReturn(
  point: PortfolioPoint,
  marketProfile: MarketProfile
) {
  return point.investedValue === 0
    ? "—"
    : formatKittyReturn(point, marketProfile);
}

type PictureItem = {
  id: string;
  svg: SVGSVGElement;
  art: HTMLElement;
  label: HTMLElement | null;
  point: PortfolioPoint;
};

function loadSvgImage(svg: SVGSVGElement): Promise<HTMLImageElement> {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", "192");
  clone.setAttribute("height", "192");
  clone.removeAttribute("class");
  clone.removeAttribute("aria-hidden");
  clone.removeAttribute("focusable");
  const source = new XMLSerializer().serializeToString(clone);
  const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("A kitty could not be drawn into the picture."));
    };
    image.src = url;
  });
}

function wrapText(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2
) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  words.forEach(word => {
    const candidate = line ? `${line} ${word}` : word;
    if (context.measureText(candidate).width <= maxWidth || !line) {
      line = candidate;
      return;
    }
    lines.push(line);
    line = word;
  });
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const clipped = lines.slice(0, maxLines);
  let last = clipped[maxLines - 1];
  while (last.length > 1 && context.measureText(`${last}…`).width > maxWidth)
    last = last.slice(0, -1);
  clipped[maxLines - 1] = `${last}…`;
  return clipped;
}

function canvasBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(new Error("The picture could not be encoded."));
    }, "image/png");
  });
}

function drawHalo(
  context: CanvasRenderingContext2D,
  entry: { item: PictureItem; x: number; y: number; size: number },
  darkMode: boolean,
  visuals: DerivedHolding | undefined
) {
  if (!visuals) return;
  const emphasis = getKittyEmphasis(
    visuals.visuals.impactNorm,
    entry.item.point.pnl
  );
  if (emphasis.haloOpacity <= 0) return;
  const pigment = getKittyPigment(visuals.visuals.colorNorm, darkMode);
  context.save();
  context.globalAlpha = emphasis.haloOpacity;
  context.strokeStyle = pigment.ink;
  context.lineWidth = emphasis.haloWidth;
  context.setLineDash(
    entry.item.point.pnl < 0 ? [entry.size * 0.03, entry.size * 0.02] : []
  );
  context.beginPath();
  context.arc(
    entry.x + entry.size / 2,
    entry.y + entry.size / 2,
    entry.size * 0.45,
    0,
    Math.PI * 2
  );
  context.stroke();
  context.restore();
}

function drawDataMarks(
  context: CanvasRenderingContext2D,
  entry: { item: PictureItem; x: number; y: number; size: number },
  darkMode: boolean
) {
  const { point } = entry.item;
  context.save();
  context.translate(entry.x, entry.y);
  context.scale(entry.size / 192, entry.size / 192);
  context.lineCap = "round";
  context.lineJoin = "round";

  const badgeX = 150;
  const badgeY = 154;
  const badgeR = 12;
  context.fillStyle = "rgba(255,255,255,.94)";
  context.strokeStyle = darkMode ? "#f5f5f4" : "#292524";
  context.lineWidth = 2;
  context.beginPath();
  context.arc(badgeX, badgeY, badgeR, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  context.strokeStyle = "#292524";
  context.lineWidth = 2.4;
  context.beginPath();
  if (point.pnl > 0) {
    context.moveTo(badgeX - 5, badgeY);
    context.lineTo(badgeX + 5, badgeY);
    context.moveTo(badgeX, badgeY - 5);
    context.lineTo(badgeX, badgeY + 5);
  } else if (point.pnl < 0) {
    context.moveTo(badgeX - 5, badgeY);
    context.lineTo(badgeX + 5, badgeY);
  } else {
    context.arc(badgeX, badgeY, 1.8, 0, Math.PI * 2);
  }
  context.stroke();

  if (point.taxSensitive) {
    context.fillStyle = "#D8AE37";
    context.strokeStyle = "#000000";
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(86, 113, 10, 0, Math.PI * 2);
    context.fill();
    context.stroke();
  }

  if (point.isETF) {
    context.fillStyle = "rgba(255,255,255,.96)";
    context.strokeStyle = "#9AA5AA";
    context.lineWidth = 1.8;
    context.beginPath();
    context.moveTo(104, 140);
    context.lineTo(128, 140);
    context.lineTo(124, 156);
    context.lineTo(108, 156);
    context.closePath();
    context.fill();
    context.stroke();
    context.beginPath();
    context.moveTo(108, 146);
    context.lineTo(124, 146);
    context.moveTo(111, 141);
    context.lineTo(113, 155);
    context.moveTo(117, 141);
    context.lineTo(117, 155);
    context.moveTo(122, 141);
    context.lineTo(120, 155);
    context.stroke();
  }

  context.restore();
}

export async function renderPortfolioPicture(
  root: HTMLElement,
  layout: PortfolioPictureLayout,
  pointsById: Map<string, PortfolioPoint>,
  {
    scope,
    includeLabels = false,
    darkMode = false,
    marketProfile,
    showHalos = false,
    visualsById,
  }: PortfolioPictureOptions
): Promise<Blob> {
  const items: PictureItem[] = Array.from(
    root.querySelectorAll<HTMLButtonElement>("[data-point-id]")
  )
    .map(button => {
      const id = button.dataset.pointId;
      const point = id ? pointsById.get(id) : undefined;
      const svg = button.querySelector<SVGSVGElement>("[data-kitty-art] svg");
      const art = button.querySelector<HTMLElement>("[data-kitty-art]");
      const label = button.querySelector<HTMLElement>("[data-kitty-label]");
      if (!id || !point || !svg || !art) return null;
      return { id, point, svg, art, label };
    })
    .filter((item): item is PictureItem => Boolean(item));

  if (!items.length)
    throw new Error("There are no kitties to put in the picture.");

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context)
    throw new Error("Canvas pictures are not supported in this browser.");
  const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
  const background = darkMode ? "#101617" : "#ffffff";
  const textColor = darkMode ? "#f5f5f4" : "#292524";

  let drawItems: Array<{
    item: PictureItem;
    x: number;
    y: number;
    size: number;
    labelX?: number;
    labelY?: number;
    labelWidth?: number;
  }>;

  if (scope === "view") {
    const rootRect = root.getBoundingClientRect();
    const width = Math.max(1, Math.round(rootRect.width));
    const height = Math.max(1, Math.round(rootRect.height));
    const outputScale = Math.min(
      1,
      4096 / (Math.max(width, height) * pixelRatio)
    );
    canvas.width = Math.round(width * outputScale * pixelRatio);
    canvas.height = Math.round(height * outputScale * pixelRatio);
    context.scale(pixelRatio * outputScale, pixelRatio * outputScale);
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);
    drawItems = items
      .map(item => {
        const rect = item.art.getBoundingClientRect();
        const visible =
          rect.right > rootRect.left &&
          rect.left < rootRect.right &&
          rect.bottom > rootRect.top &&
          rect.top < rootRect.bottom;
        if (!visible) return null;
        const labelRect = item.label?.getBoundingClientRect();
        return {
          item,
          x: rect.left - rootRect.left,
          y: rect.top - rootRect.top,
          size: rect.width,
          labelX: labelRect
            ? labelRect.left - rootRect.left + labelRect.width / 2
            : undefined,
          labelY: labelRect ? labelRect.top - rootRect.top + 14 : undefined,
          labelWidth: labelRect?.width,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));
  } else {
    const outputScale = Math.min(
      1,
      4096 / (Math.max(layout.width, layout.height) * pixelRatio)
    );
    canvas.width = Math.max(
      1,
      Math.round(layout.width * outputScale * pixelRatio)
    );
    canvas.height = Math.max(
      1,
      Math.round(layout.height * outputScale * pixelRatio)
    );
    context.scale(pixelRatio * outputScale, pixelRatio * outputScale);
    context.fillStyle = background;
    context.fillRect(0, 0, layout.width, layout.height);
    const byId = new Map(items.map(item => [item.id, item]));
    drawItems = layout.cats
      .map(cat => {
        const item = byId.get(cat.id);
        if (!item) return null;
        return {
          item,
          x: cat.x - cat.size / 2,
          y: cat.y - cat.size / 2,
          size: cat.size,
          labelX: cat.x,
          labelY: cat.y + cat.size / 2 + 18,
          labelWidth: 190,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));
  }

  if (!drawItems.length)
    throw new Error("No kitties are visible in this picture.");

  for (const entry of drawItems) {
    if (showHalos)
      drawHalo(context, entry, darkMode, visualsById?.get(entry.item.id));
    const image = await loadSvgImage(entry.item.svg);
    context.drawImage(image, entry.x, entry.y, entry.size, entry.size);
    drawDataMarks(context, entry, darkMode);
  }

  if (includeLabels) {
    context.fillStyle = textColor;
    context.font = '12px "DM Mono", ui-monospace, monospace';
    context.textAlign = "center";
    context.textBaseline = "top";
    drawItems.forEach(entry => {
      const labelWidth = entry.labelWidth ?? 190;
      const lines = wrapText(context, entry.item.point.company, labelWidth, 2);
      const returnText = formatPortfolioPictureReturn(
        entry.item.point,
        marketProfile
      );
      const startY = entry.labelY ?? entry.y + entry.size + 8;
      lines.forEach((line, index) => {
        context.fillText(
          line,
          entry.labelX ?? entry.x + entry.size / 2,
          startY + index * 14
        );
      });
      context.fillText(
        returnText,
        entry.labelX ?? entry.x + entry.size / 2,
        startY + lines.length * 14 + 2
      );
    });
  }

  return canvasBlob(canvas);
}
