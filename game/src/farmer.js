// Farmer Gus: the chaser. Four states, one job each:
// PATROL — wanders the farm looking for the turkey.
// CHASE — has line of sight: runs the turkey down.
// SEARCH — lost the turkey: walks to the last spot he saw it, looks around.
// STALK — the turkey is spotted but far: closes in, then sprints when close.
// A haystack breaks his sight; a fence blocks it. He never teleports.
import { FARMER } from './config.js';
import { lineOfSightBlocked, resolveSolids, insideHaystack } from './world.js';

export function createFarmer(stage) {
  return {
    x: stage.play.right - 120,
    y: stage.play.top + 60,
    r: FARMER.radius,
    state: 'patrol',
    dirX: -1,
    dirY: 0.4,
    lastSeen: null, // {x, y, atMs}
    searchTimerMs: 0,
    patrolTimerMs: 0,
    spotted: 0, // 0..1 alert meter; full = he sprints
    speedMul: stage.def.farmerSpeed,
    facing: -1,
  };
}

export function updateFarmer(farmer, turkey, stage, dtMs, nowMs, events) {
  const dt = dtMs / 1000;
  const hidden = !!insideHaystack(turkey.x, turkey.y, stage);
  const dist = Math.hypot(turkey.x - farmer.x, turkey.y - farmer.y);
  const canSee =
    !hidden &&
    dist < FARMER.sightRange &&
    !lineOfSightBlocked(farmer.x, farmer.y, turkey.x, turkey.y, stage);

  if (canSee) {
    farmer.lastSeen = { x: turkey.x, y: turkey.y, atMs: nowMs };
    farmer.spotted = Math.min(1, farmer.spotted + dt * 1.6);
    if (farmer.state !== 'chase' && farmer.spotted > 0.35) {
      farmer.state = 'chase';
      events.spotted();
    }
  } else {
    farmer.spotted = Math.max(0, farmer.spotted - dt * 0.5);
    if (farmer.state === 'chase') {
      farmer.state = 'search';
      farmer.searchTimerMs = 2600;
      events.lostTrail();
    }
  }

  let speed = FARMER.patrolSpeed * farmer.speedMul;
  let tx = farmer.x;
  let ty = farmer.y;

  if (farmer.state === 'chase') {
    speed = (farmer.spotted >= 1 ? FARMER.sprintSpeed : FARMER.chaseSpeed) * farmer.speedMul;
    tx = turkey.x;
    ty = turkey.y;
  } else if (farmer.state === 'search' && farmer.lastSeen) {
    speed = FARMER.searchSpeed * farmer.speedMul;
    tx = farmer.lastSeen.x;
    ty = farmer.lastSeen.y;
    farmer.searchTimerMs -= dtMs;
    if (farmer.searchTimerMs <= 0) {
      farmer.state = 'patrol';
      farmer.patrolTimerMs = 0;
    }
  } else {
    // PATROL: drift in a wandering direction, turning at walls and obstacles.
    farmer.patrolTimerMs -= dtMs;
    if (farmer.patrolTimerMs <= 0) {
      farmer.patrolTimerMs = 1800 + Math.random() * 1600;
      const a = Math.random() * Math.PI * 2;
      farmer.dirX = Math.cos(a);
      farmer.dirY = Math.sin(a);
    }
    tx = farmer.x + farmer.dirX * 100;
    ty = farmer.y + farmer.dirY * 100;
    // Steer away from the playfield edges.
    if (farmer.x < stage.play.left + 50) farmer.dirX = Math.abs(farmer.dirX);
    if (farmer.x > stage.play.right - 50) farmer.dirX = -Math.abs(farmer.dirX);
    if (farmer.y < stage.play.top + 50) farmer.dirY = Math.abs(farmer.dirY);
    if (farmer.y > stage.play.bottom - 50) farmer.dirY = -Math.abs(farmer.dirY);
  }

  const dx = tx - farmer.x;
  const dy = ty - farmer.y;
  const d = Math.hypot(dx, dy);
  if (d > 1) {
    farmer.x += (dx / d) * speed * dt;
    farmer.y += (dy / d) * speed * dt;
    farmer.facing = dx >= 0 ? 1 : -1;
  }
  resolveSolids(farmer, stage);
  return dist;
}
