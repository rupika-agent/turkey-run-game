// The turkey: the player. Walks with keys, sprints on Shift (stamina),
// walks to a clicked point, waddles (bob + tilt), hides in haystacks,
// and gets caught when Farmer Gus touches it.
import { TURKEY, SCORE } from './config.js';
import { resolveSolids, insideHaystack, insideOven } from './world.js';

export function createTurkey(spawn) {
  return {
    x: spawn.x,
    y: spawn.y,
    r: TURKEY.radius,
    facing: 1,
    stamina: TURKEY.maxStamina,
    invulnerableUntilMs: 0,
    hidden: false,
    waddlePhase: 0,
    moving: false,
    distanceRun: 0, // metres, for the score
  };
}

export function updateTurkey(turkey, input, stage, dtMs, nowMs) {
  const dt = dtMs / 1000;
  const axis = input.axis();
  let vx = axis.x;
  let vy = axis.y;

  // Click-to-move when no keys are held.
  if (vx === 0 && vy === 0 && input.moveTarget) {
    const dx = input.moveTarget.x - turkey.x;
    const dy = input.moveTarget.y - turkey.y;
    const d = Math.hypot(dx, dy);
    if (d < 8) {
      input.clearMoveTarget();
    } else {
      vx = dx / d;
      vy = dy / d;
    }
  }

  const sprinting = input.sprinting() && turkey.stamina > 1 && (vx !== 0 || vy !== 0);
  const speed = sprinting ? TURKEY.sprintSpeed : TURKEY.walkSpeed;
  if (sprinting) turkey.stamina = Math.max(0, turkey.stamina - TURKEY.sprintDrain * dt);
  else turkey.stamina = Math.min(TURKEY.maxStamina, turkey.stamina + TURKEY.sprintRegen * dt);

  const prevX = turkey.x;
  const prevY = turkey.y;
  // Axis-separated movement: resolve solids after each axis so the turkey
  // slides along a fence instead of stopping dead when pushing into it.
  turkey.x += vx * speed * dt;
  resolveSolids(turkey, stage);
  turkey.y += vy * speed * dt;
  resolveSolids(turkey, stage);
  turkey.moving = vx !== 0 || vy !== 0;
  if (turkey.moving) {
    turkey.waddlePhase += dt * (sprinting ? 16 : 11);
    if (vx !== 0) turkey.facing = vx > 0 ? 1 : -1;
    turkey.distanceRun += (Math.hypot(turkey.x - prevX, turkey.y - prevY) / 40) * SCORE.distancePerMetre;
  }
  turkey.hidden = !!insideHaystack(turkey.x, turkey.y, stage);
  return { oven: !!insideOven(turkey.x, turkey.y, stage), invulnerable: nowMs < turkey.invulnerableUntilMs };
}
