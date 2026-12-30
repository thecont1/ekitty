import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";
import { gsap } from "gsap";
import type { PackResult, TimelineResult } from "@/lib/packField";

type FieldLayout = PackResult | TimelineResult;

type FieldChoreographyOptions = {
  rootRef: RefObject<HTMLElement | null>;
  worldRef: RefObject<HTMLDivElement | null>;
  zeroLineRef: RefObject<HTMLDivElement | null>;
  pinnedRowRef: RefObject<HTMLDivElement | null>;
  layout: FieldLayout | null;
  activeDataKey: string;
  frozen: boolean;
  reducedMotion: boolean;
  offsetX: number;
  offsetY: number;
  scale: number;
  mutedIds: Set<string>;
  selectedId: string | null;
  monthRowPinned: boolean;
};

export function useFieldChoreography({
  rootRef,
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
}: FieldChoreographyOptions) {
  const worldDataKeyRef = useRef<string | null>(null);
  const worldElementRef = useRef<HTMLDivElement | null>(null);
  const animate = !frozen && !reducedMotion;

  useLayoutEffect(() => {
    const world = worldRef.current;
    if (!world) return;
    gsap.killTweensOf(world);
    const firstForData =
      worldDataKeyRef.current !== activeDataKey ||
      worldElementRef.current !== world;
    const transform = {
      x: offsetX,
      y: offsetY,
      scale,
      opacity: 1,
      transformOrigin: "0 0",
      force3D: true,
    };
    if (!animate || firstForData || !layout) {
      gsap.set(world, transform);
    } else {
      gsap.to(world, {
        ...transform,
        duration: 0.45,
        ease: "power3.inOut",
        overwrite: "auto",
      });
    }
    worldDataKeyRef.current = activeDataKey;
    worldElementRef.current = world;
  }, [activeDataKey, animate, layout, offsetX, offsetY, scale, worldRef]);

  useLayoutEffect(() => {
    if (animate) return;
    const world = worldRef.current;
    if (!world) return;
    const art = Array.from(
      world.querySelectorAll<HTMLElement>("[data-kitty-art]")
    );
    const zeroLine = zeroLineRef.current;
    const monthLabels = Array.from(
      world.querySelectorAll<HTMLElement>("[data-month-label]")
    );
    const focusRings = Array.from(
      world.querySelectorAll<HTMLElement>('[data-ring="focus"]')
    );
    gsap.killTweensOf(art);
    if (zeroLine) gsap.killTweensOf(zeroLine);
    gsap.killTweensOf(monthLabels);
    gsap.killTweensOf(focusRings);
    gsap.set(art, {
      opacity: (index, target) =>
        mutedIds.has(target.dataset.kittyArt ?? "") ? 0.2 : 1,
      scale: (index, target) =>
        mutedIds.has(target.dataset.kittyArt ?? "") ? 0.985 : 1,
      y: 0,
    });
    if (zeroLine) gsap.set(zeroLine, { scaleX: 1 });
    gsap.set(monthLabels, { opacity: 1, y: 0 });
    gsap.set(focusRings, { opacity: 1, scale: 1 });
    gsap.set(world, { opacity: 1 });
  }, [animate, mutedIds, worldRef, zeroLineRef]);

  useLayoutEffect(() => {
    const row = pinnedRowRef.current;
    if (!row) return;
    gsap.killTweensOf(row);
    if (!animate) {
      gsap.set(row, { y: 0, opacity: monthRowPinned ? 1 : 0 });
      return;
    }
    gsap.to(row, {
      y: monthRowPinned ? 0 : -8,
      opacity: monthRowPinned ? 1 : 0,
      duration: 0.25,
      ease: "power2.out",
      overwrite: "auto",
    });
  }, [animate, monthRowPinned, pinnedRowRef]);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const art = Array.from(
      root.querySelectorAll<HTMLElement>("[data-kitty-art]")
    );
    if (!art.length) return;
    const mutedFor = (target: HTMLElement) =>
      mutedIds.has(target.dataset.kittyArt ?? "");
    gsap.killTweensOf(art);
    if (!animate) {
      gsap.set(art, {
        opacity: (index, target) => (mutedFor(target) ? 0.2 : 1),
        scale: (index, target) => (mutedFor(target) ? 0.985 : 1),
        transformOrigin: "center center",
      });
      return;
    }
    gsap.to(art, {
      opacity: (index, target) => (mutedFor(target) ? 0.2 : 1),
      scale: (index, target) => (mutedFor(target) ? 0.985 : 1),
      y: 0,
      transformOrigin: "center center",
      duration: 0.25,
      stagger: {
        each: Math.min(0.012, 0.2 / Math.max(1, art.length - 1)),
        from: "start",
      },
      ease: "power2.out",
      overwrite: "auto",
    });
  }, [animate, layout, mutedIds, rootRef]);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || !selectedId || !animate) return;
    const button = root.querySelector(
      `[data-point-id="${CSS.escape(selectedId)}"]`
    );
    const ring = button?.querySelector<HTMLElement>('[data-ring="focus"]');
    if (!ring) return;
    gsap.fromTo(
      ring,
      { opacity: 0, scale: 0.9 },
      {
        opacity: 1,
        scale: 1,
        duration: 0.25,
        ease: "back.out(1.4)",
        overwrite: "auto",
      }
    );
  }, [animate, rootRef, selectedId]);

  const playOpening = useCallback(() => {
    const world = worldRef.current;
    const root = rootRef.current;
    if (!world || !root || !layout) return;
    const rootRect = root.getBoundingClientRect();
    const wrappers = Array.from(
      world.querySelectorAll<HTMLElement>("[data-motion-order]")
    )
      .sort(
        (left, right) =>
          Number(left.dataset.motionOrder) - Number(right.dataset.motionOrder)
      )
      .filter(wrapper => {
        const target =
          wrapper.querySelector<HTMLElement>("[data-point-id]") ?? wrapper;
        const rect = target.getBoundingClientRect();
        return (
          rect.right > rootRect.left &&
          rect.left < rootRect.right &&
          rect.bottom > rootRect.top &&
          rect.top < rootRect.bottom
        );
      });
    const art = wrappers
      .map(wrapper => wrapper.querySelector<HTMLElement>("[data-kitty-art]"))
      .filter((element): element is HTMLElement => Boolean(element));
    gsap.killTweensOf(art);
    if (!animate) {
      gsap.set(art, {
        opacity: (index, target) =>
          mutedIds.has(target.dataset.kittyArt ?? "") ? 0.2 : 1,
        scale: (index, target) =>
          mutedIds.has(target.dataset.kittyArt ?? "") ? 0.985 : 1,
        y: 0,
      });
      gsap.set(world, { opacity: 1 });
      if (zeroLineRef.current) gsap.set(zeroLineRef.current, { scaleX: 1 });
      return;
    }
    gsap.set(world, { opacity: 1 });
    gsap.fromTo(
      art,
      { opacity: 0, scale: 0.96, y: 12 },
      {
        opacity: (index, target) =>
          mutedIds.has(target.dataset.kittyArt ?? "") ? 0.2 : 1,
        scale: (index, target) =>
          mutedIds.has(target.dataset.kittyArt ?? "") ? 0.985 : 1,
        y: 0,
        duration: 0.55,
        stagger: {
          each: Math.min(0.006, 0.35 / Math.max(1, art.length - 1)),
          from: "start",
        },
        ease: "power3.out",
        overwrite: "auto",
      }
    );
    if (zeroLineRef.current) {
      gsap.fromTo(
        zeroLineRef.current,
        { scaleX: 0 },
        {
          scaleX: 1,
          transformOrigin: "left center",
          duration: 0.7,
          ease: "power3.out",
          overwrite: "auto",
        }
      );
    }
    const monthLabels = Array.from(
      world.querySelectorAll<HTMLElement>("[data-month-label]")
    );
    if (monthLabels.length) {
      gsap.fromTo(
        monthLabels,
        { opacity: 0, y: 6 },
        {
          opacity: 1,
          y: 0,
          duration: 0.35,
          stagger: 0.025,
          delay: 0.2,
          ease: "power2.out",
          overwrite: "auto",
        }
      );
    }
  }, [animate, layout, mutedIds, rootRef, worldRef, zeroLineRef]);

  return { playOpening };
}
