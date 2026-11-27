// Level generation and collision. Each stage is one screen-sized arena:
// the turkey starts at the left, the exit gate is on the right, and between
// them sit fences (solid), haystacks (hide in them), corn (points), the oven
// (stage 3, a hot zone) and falling carving knives (telegraphed by shadows).
import { VIEW, STAGES } from './config.js';
import { makeRng } from './random.js';

const PLAY_TOP = VIEW.hudHeight + 14;
const PLAY_BOTTOM = VIEW.height - 16;
const PLAY_LEFT = 16;
const PLAY_RIGHT = VIEW.width - 16;

export function buildStage(stageIndex, seed) {
  const def = STAGES[stageIndex];
  const rng = makeRng(seed * 7919 + stageIndex * 104729 + 13);
  const obstacles = []; // {x, y, w, h, kind: 'fence'|'hay'|'table'|'oven'}
  const corn = [];
  const knives = []; // falling knives, spawned during play
  const placed = [];

  function overlaps(x, y, w, h, margin) {
    for (const o of obstacles) {
      if (x < o.x + o.w + margin && x + w > o.x - margin && y < o.y + o.h + margin && y + h > o.y - margin) {
        return true;
      }
    }
    return false;
  }
  function freeSpot(w, h, margin) {
    for (let tries = 0; tries < 60; tries++) {
      const x = rng.range(PLAY_LEFT + 90, PLAY_RIGHT - w - 110);
      const y = rng.range(PLAY_TOP + 20, PLAY_BOTTOM - h - 10);
      if (!overlaps(x, y, w, h, margin)) return { x, y };
    }
    return null;
  }

  // Fences: long solid blocks the turkey must walk around.
  for (let i = 0; i < def.fences; i++) {
    const horizontal = rng.chance(0.5);
    const w = horizontal ? rng.range(110, 190) : 26;
    const h = horizontal ? 26 : rng.range(90, 150);
    const spot = freeSpot(w, h, 46);
    if (spot) obstacles.push({ ...spot, w, h, kind: 'fence' });
  }
  // Haystacks: round hiding spots. Inside one, the farmer cannot see you.
  for (let i = 0; i < def.haystacks; i++) {
    const spot = freeSpot(64, 64, 40);
    if (spot) obstacles.push({ ...spot, w: 64, h: 64, kind: 'hay' });
  }
  // Stage 3: the kitchen — a hot oven zone and a table to circle.
  if (def.oven) {
    const oven = { x: VIEW.width / 2 - 90, y: PLAY_TOP + 40, w: 120, h: 84, kind: 'oven' };
    obstacles.push(oven);
    const table = freeSpot(150, 54, 50);
    if (table) obstacles.push({ ...table, w: 150, h: 54, kind: 'table' });
  }

  // Corn scattered in the open, never inside an obstacle.
  for (let i = 0; i < def.cornCount; i++) {
    const spot = freeSpot(20, 20, 26);
    if (!spot) continue;
    const golden = i === 0; // one golden corn per stage, worth 5x
    corn.push({ x: spot.x + 10, y: spot.y + 10, r: 11, golden, taken: false, bob: rng.range(0, 6.28) });
    placed.push(spot);
  }

  return {
    def,
    index: stageIndex,
    obstacles,
    corn,
    knives,
    knifeTimerMs: 1200,
    exit: { x: VIEW.width - 52, y: VIEW.height / 2 - 52, w: 36, h: 104 },
    spawn: { x: 70, y: VIEW.height / 2 },
    play: { top: PLAY_TOP, bottom: PLAY_BOTTOM, left: PLAY_LEFT, right: PLAY_RIGHT },
  };
}

// Circle vs rectangle test used for solid obstacles.
export function circleHitsRect(cx, cy, r, rect) {
  const nx = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const ny = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - nx;
  const dy = cy - ny;
  return dx * dx + dy * dy < r * r;
}

// Push a moving circle out of solid rectangles; haystacks are not solid.
export function resolveSolids(entity, stage) {
  for (const o of stage.obstacles) {
    if (o.kind === 'hay') continue;
    if (!circleHitsRect(entity.x, entity.y, entity.r, o)) continue;
    const nx = Math.max(o.x, Math.min(entity.x, o.x + o.w));
    const ny = Math.max(o.y, Math.min(entity.y, o.y + o.h));
    let dx = entity.x - nx;
    let dy = entity.y - ny;
    const d = Math.hypot(dx, dy);
    if (d === 0) {
      // Center inside the block: push out along the shortest side.
      const left = entity.x - o.x;
      const right = o.x + o.w - entity.x;
      const top = entity.y - o.y;
      const bottom = o.y + o.h - entity.y;
      const m = Math.min(left, right, top, bottom);
      if (m === left) entity.x = o.x - entity.r;
      else if (m === right) entity.x = o.x + o.w + entity.r;
      else if (m === top) entity.y = o.y - entity.r;
      else entity.y = o.y + o.h + entity.r;
      continue;
    }
    dx /= d;
    dy /= d;
    entity.x = nx + dx * entity.r;
    entity.y = ny + dy * entity.r;
  }
  const p = stage.play;
  entity.x = Math.max(p.left + entity.r, Math.min(p.right - entity.r, entity.x));
  entity.y = Math.max(p.top + entity.r, Math.min(p.bottom - entity.r, entity.y));
}

export function insideHaystack(x, y, stage) {
  for (const o of stage.obstacles) {
    if (o.kind !== 'hay') continue;
    const cx = o.x + o.w / 2;
    const cy = o.y + o.h / 2;
    if (Math.hypot(x - cx, y - cy) < 34) return o;
  }
  return null;
}

export function insideOven(x, y, stage) {
  for (const o of stage.obstacles) {
    if (o.kind !== 'oven') continue;
    // The oven's hot glow extends a little past its body.
    if (x > o.x - 18 && x < o.x + o.w + 18 && y > o.y - 18 && y < o.y + o.h + 18) return o;
  }
  return null;
}

// Line of sight: blocked by fences, tables and the oven — but not by hay.
export function lineOfSightBlocked(ax, ay, bx, by, stage) {
  for (const o of stage.obstacles) {
    if (o.kind === 'hay') continue;
    if (segmentHitsRect(ax, ay, bx, by, o)) return true;
  }
  return false;
}

function segmentHitsRect(ax, ay, bx, by, r) {
  // Slab test for a segment against an axis-aligned rectangle.
  const dx = bx - ax;
  const dy = by - ay;
  let tmin = 0;
  let tmax = 1;
  if (dx === 0) {
    if (ax < r.x || ax > r.x + r.w) return false;
  } else {
    let t1 = (r.x - ax) / dx;
    let t2 = (r.x + r.w - ax) / dx;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }
  if (dy === 0) {
    if (ay < r.y || ay > r.y + r.h) return false;
  } else {
    let t1 = (r.y - ay) / dy;
    let t2 = (r.y + r.h - ay) / dy;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }
  return true;
}
