/**
 * Inkfield Menagerie: Transactions field-physics geometry shared by the
 * simulation loop and its tests. Pure functions only — no React, no DOM.
 */

export type FieldNode = { x: number; y: number; vx: number; vy: number };
export type SettleBounds = {
  width: number;
  height: number;
  radiusFor: (node: FieldNode, index: number) => number;
};
export type FieldRestState = { elapsedMs: number; quietMs: number; sleeping?: boolean };

/** Stop after 7s even when dense constraints cannot reach mathematical equilibrium. */
export const FIELD_MAX_ACTIVE_MS = 7_000;
/** Require a sustained quiet window before sleeping; one calm frame is insufficient. */
export const FIELD_QUIET_MS = 550;
/** Largest per-frame node displacement (px) still considered visually quiet. */
export const FIELD_QUIET_STEP_PX = 0.04;

export function advanceFieldRest(state: FieldRestState, elapsedMs: number, maximumStepPx: number): FieldRestState {
  const nextElapsedMs = state.elapsedMs + Math.max(0, elapsedMs);
  const nextQuietMs = maximumStepPx <= FIELD_QUIET_STEP_PX ? state.quietMs + Math.max(0, elapsedMs) : 0;
  return {
    elapsedMs: nextElapsedMs,
    quietMs: nextQuietMs,
    sleeping: nextQuietMs >= FIELD_QUIET_MS || nextElapsedMs >= FIELD_MAX_ACTIVE_MS,
  };
}

/** Remove residual kinetic/sub-pixel noise when the active simulation burst ends. */
export function settleFieldNodes(nodes: FieldNode[], bounds: SettleBounds) {
  nodes.forEach((node, index) => {
    const radiusValue = bounds.radiusFor(node, index);
    const radius = Number.isFinite(radiusValue) ? Math.max(0, radiusValue) : 0;
    const minX = Math.min(radius, bounds.width / 2);
    const maxX = Math.max(minX, bounds.width - radius);
    const minY = Math.min(radius, bounds.height / 2);
    const maxY = Math.max(minY, bounds.height - radius);
    node.x = Math.max(minX, Math.min(maxX, Math.round(node.x)));
    node.y = Math.max(minY, Math.min(maxY, Math.round(node.y)));
    node.vx = 0;
    node.vy = 0;
  });
}

/** The restored silhouette spans roughly three quarters of the rendered SVG box. */
export const KITTY_HITBOX_WIDTH_RATIO = 0.75;
/** Small constant gap (px) added on top of size-proportional clearance. */
export const SEPARATION_FLOOR_PX = 6;

/** Collision radius of one kitty for a rendered box edge of `size` px. */
export function kittyCollisionRadius(size: number) {
  return (size * KITTY_HITBOX_WIDTH_RATIO) / 2;
}

/** Breathing room scales with the combined size of the two kitties. */
export function pairwiseClearance(radiusA: number, radiusB: number, spaciousness: number) {
  const combined = radiusA + radiusB;
  return combined * (0.08 + spaciousness * 0.24) + SEPARATION_FLOOR_PX;
}

export function desiredSeparation(radiusA: number, radiusB: number, spaciousness: number) {
  return radiusA + radiusB + pairwiseClearance(radiusA, radiusB, spaciousness);
}

/** Positional overlap resolver used by the remaining Transactions simulation. */
export function separatePairwise(
  nodes: FieldNode[],
  radii: number[],
  spaciousness: number,
  strength: number,
  passes: number,
) {
  for (let pass = 0; pass < passes; pass += 1) {
    for (let left = 0; left < nodes.length; left += 1) {
      for (let right = left + 1; right < nodes.length; right += 1) {
        const a = nodes[left];
        const b = nodes[right];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distance = Math.hypot(dx, dy);
        const desired = desiredSeparation(radii[left], radii[right], spaciousness);
        if (distance >= desired) continue;
        const normalX = distance > 0.01 ? dx / distance : 0;
        const normalY = distance > 0.01 ? dy / distance : left % 2 === 0 ? 1 : -1;
        const push = ((desired - distance) / 2) * strength;
        a.x -= normalX * push;
        a.y -= normalY * push;
        b.x += normalX * push;
        b.y += normalY * push;
      }
    }
  }
}
