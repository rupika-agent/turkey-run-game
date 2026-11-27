// All drawing: the farm and kitchen, the turkey, Farmer Gus, knives, corn,
// the HUD, and the title / stage-clear / caught / escaped screens.
// Everything is drawn from code — no image files, no fonts fetched.
import { VIEW, PALETTE, TURKEY } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawGround(ctx, stage, timeMs) {
  const kitchen = stage.index === 2;
  ctx.fillStyle = kitchen ? '#c98d5f' : PALETTE.grass;
  ctx.fillRect(0, VIEW.hudHeight, VIEW.width, VIEW.height - VIEW.hudHeight);
  if (kitchen) {
    // Kitchen checkerboard tiles.
    ctx.fillStyle = '#b57a4e';
    const s = 48;
    for (let y = 0; y < 10; y++) {
      for (let x = 0; x < 20; x++) {
        if ((x + y) % 2 === 0) ctx.fillRect(x * s, VIEW.hudHeight + y * s, s, s);
      }
    }
  } else {
    // Grass tufts and dirt patches, deterministic from position.
    ctx.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 46; i++) {
      const x = (i * 173) % VIEW.width;
      const y = VIEW.hudHeight + ((i * 97) % (VIEW.height - VIEW.hudHeight - 20)) + 10;
      ctx.fillRect(x, y, 14, 4);
      ctx.fillRect(x + 4, y - 4, 4, 8);
    }
    ctx.fillStyle = PALETTE.dirt;
    for (let i = 0; i < 7; i++) {
      const x = (i * 271 + 60) % VIEW.width;
      const y = VIEW.hudHeight + 40 + ((i * 131) % 360);
      ctx.beginPath();
      ctx.ellipse(x, y, 42, 18, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    // The barn in the back corner, fully inside the playfield.
    ctx.fillStyle = PALETTE.barnRed;
    ctx.fillRect(18, VIEW.hudHeight + 26, 96, 56);
    ctx.fillStyle = '#7c2b21';
    ctx.beginPath();
    ctx.moveTo(10, VIEW.hudHeight + 28);
    ctx.lineTo(66, VIEW.hudHeight + 2);
    ctx.lineTo(122, VIEW.hudHeight + 28);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('BARN', 44, VIEW.hudHeight + 60);
  }
  // A warm autumn border.
  ctx.strokeStyle = 'rgba(90, 45, 12, 0.55)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, VIEW.hudHeight + 3, VIEW.width - 6, VIEW.height - VIEW.hudHeight - 6);
}

function drawObstacle(ctx, o, timeMs) {
  if (o.kind === 'fence') {
    ctx.fillStyle = PALETTE.fence;
    roundRect(ctx, o.x, o.y, o.w, o.h, 6);
    ctx.fill();
    ctx.fillStyle = '#a06a35';
    const step = o.w > o.h ? 26 : 26;
    if (o.w > o.h) {
      for (let x = o.x + 8; x < o.x + o.w - 8; x += step) ctx.fillRect(x, o.y + 4, 4, o.h - 8);
    } else {
      for (let y = o.y + 8; y < o.y + o.h - 8; y += step) ctx.fillRect(o.x + 4, y, o.w - 8, 4);
    }
  } else if (o.kind === 'hay') {
    ctx.fillStyle = PALETTE.hay;
    ctx.beginPath();
    ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, 34, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.hayDark;
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(o.x + o.w / 2 + i * 10, o.y + 10);
      ctx.quadraticCurveTo(o.x + o.w / 2 + i * 12, o.y + o.h / 2, o.x + o.w / 2 + i * 8, o.y + o.h - 10);
      ctx.stroke();
    }
  } else if (o.kind === 'table') {
    ctx.fillStyle = '#7a4a21';
    roundRect(ctx, o.x, o.y, o.w, o.h, 8);
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    roundRect(ctx, o.x + 6, o.y + 6, o.w - 12, o.h - 12, 6);
    ctx.fill();
    ctx.fillStyle = '#d92b2b';
    ctx.beginPath();
    ctx.arc(o.x + 30, o.y + o.h / 2, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e3b93c';
    ctx.beginPath();
    ctx.arc(o.x + o.w - 34, o.y + o.h / 2, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (o.kind === 'oven') {
    const glow = 0.55 + 0.35 * Math.sin(timeMs / 280);
    ctx.fillStyle = `rgba(255, 122, 47, ${0.25 * glow})`;
    ctx.beginPath();
    ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w / 2 + 22, o.h / 2 + 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.oven;
    roundRect(ctx, o.x, o.y, o.w, o.h, 8);
    ctx.fill();
    ctx.fillStyle = `rgba(255, ${Math.floor(90 + 80 * glow)}, 30, 0.95)`;
    roundRect(ctx, o.x + 14, o.y + 16, o.w - 28, o.h - 34, 6);
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOT!', o.x + o.w / 2, o.y + o.h - 6);
    ctx.textAlign = 'left';
  }
}

function drawCorn(ctx, c, timeMs) {
  if (c.taken) return;
  const bob = Math.sin(timeMs / 300 + c.bob) * 3;
  ctx.save();
  ctx.translate(c.x, c.y + bob);
  ctx.fillStyle = c.golden ? '#ffb700' : PALETTE.corn;
  ctx.beginPath();
  ctx.ellipse(0, 0, 10, 13, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c98a00';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-4, -8);
  ctx.lineTo(-4, 8);
  ctx.moveTo(1, -9);
  ctx.lineTo(1, 9);
  ctx.moveTo(6, -6);
  ctx.lineTo(6, 6);
  ctx.stroke();
  ctx.fillStyle = '#5da24a';
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.lineTo(-8, 20);
  ctx.lineTo(8, 20);
  ctx.closePath();
  ctx.fill();
  if (c.golden) {
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 17 + Math.sin(timeMs / 200) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawKnife(ctx, k) {
  // A falling carving knife: its shadow on the ground telegraphs the landing.
  const progress = Math.min(1, k.ageMs / k.fallMs);
  const y = k.startY + (k.y - k.startY) * progress * progress;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(k.x, k.y + 14, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(k.x, y);
  ctx.rotate(0.5);
  ctx.fillStyle = PALETTE.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(7, -4);
  ctx.lineTo(5, 8);
  ctx.lineTo(-5, 8);
  ctx.lineTo(-7, -4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.knifeHandle;
  ctx.fillRect(-5, 8, 10, 12);
  ctx.restore();
}

export function drawTurkey(ctx, t, nowMs) {
  const blink = nowMs < t.invulnerableUntilMs && Math.floor(nowMs / 120) % 2 === 0;
  ctx.save();
  ctx.translate(t.x, t.y);
  if (blink) ctx.globalAlpha = 0.35;
  const wobble = t.moving ? Math.sin(t.waddlePhase) * 0.12 : 0;
  ctx.rotate(wobble * t.facing);
  // Tail feathers, fanned.
  ctx.fillStyle = '#a0662c';
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.rotate((-t.facing * Math.PI) / 2 + i * 0.35 + (t.facing < 0 ? Math.PI : 0));
    ctx.beginPath();
    ctx.ellipse(-t.facing * 20, i * 4, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(0, 0, 19, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = PALETTE.turkeyWing;
  ctx.beginPath();
  ctx.ellipse(-3, 2, 11, 7, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // Head + beak, facing the movement direction.
  const hx = t.facing * 16;
  ctx.fillStyle = PALETTE.turkeyHead;
  ctx.beginPath();
  ctx.arc(hx, -13, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f7b731';
  ctx.beginPath();
  ctx.moveTo(hx + t.facing * 8, -14);
  ctx.lineTo(hx + t.facing * 16, -11);
  ctx.lineTo(hx + t.facing * 8, -9);
  ctx.closePath();
  ctx.fill();
  // Wattle and eye.
  ctx.fillStyle = PALETTE.turkeyWattle;
  ctx.beginPath();
  ctx.ellipse(hx + t.facing * 4, -5, 3, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(hx + t.facing * 3, -15, 2, 0, Math.PI * 2);
  ctx.fill();
  // Feet, mid-waddle.
  ctx.strokeStyle = '#f7b731';
  ctx.lineWidth = 3;
  const step = t.moving ? Math.sin(t.waddlePhase) * 5 : 0;
  ctx.beginPath();
  ctx.moveTo(-6, 13);
  ctx.lineTo(-6 + step, 19);
  ctx.moveTo(6, 13);
  ctx.lineTo(6 - step, 19);
  ctx.stroke();
  ctx.restore();

  if (t.hidden) {
    ctx.fillStyle = 'rgba(255, 243, 214, 0.9)';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIDDEN!', t.x, t.y - 30);
    ctx.textAlign = 'left';
  }
}

export function drawFarmer(ctx, f, nowMs) {
  ctx.save();
  ctx.translate(f.x, f.y);
  // Straw hat.
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(0, -16, 22, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -18, 11, Math.PI, 0);
  ctx.fill();
  // Head.
  ctx.fillStyle = PALETTE.farmerSkin;
  ctx.beginPath();
  ctx.arc(0, -8, 11, 0, Math.PI * 2);
  ctx.fill();
  // Moustache + eyes.
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(-7, -4, 14, 3);
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(-4 + f.facing * 2, -11, 1.8, 0, Math.PI * 2);
  ctx.arc(4 + f.facing * 2, -11, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // Body: shirt + overalls.
  ctx.fillStyle = PALETTE.farmerShirt;
  roundRect(ctx, -13, 2, 26, 18, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(-11, 12, 22, 12);
  // Legs, running.
  ctx.strokeStyle = PALETTE.farmerOveralls;
  ctx.lineWidth = 5;
  const run = f.state === 'patrol' ? 0 : Math.sin(nowMs / 90) * 6;
  ctx.beginPath();
  ctx.moveTo(-6, 22);
  ctx.lineTo(-6 + run, 30);
  ctx.moveTo(6, 22);
  ctx.lineTo(6 - run, 30);
  ctx.stroke();
  // A pitchfork when chasing.
  if (f.state === 'chase') {
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(22, -26);
    ctx.stroke();
    ctx.strokeStyle = '#dfe6ee';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(22, -26);
    ctx.lineTo(18, -34);
    ctx.moveTo(22, -26);
    ctx.lineTo(22, -35);
    ctx.moveTo(22, -26);
    ctx.lineTo(26, -34);
    ctx.stroke();
  }
  ctx.restore();

  // State label + alert meter above his head.
  ctx.textAlign = 'center';
  ctx.font = 'bold 11px sans-serif';
  if (f.state === 'chase') {
    ctx.fillStyle = PALETTE.alert;
    ctx.fillText(f.spotted >= 1 ? 'GOTCHA!' : 'HEY! COME BACK!', f.x, f.y - 40);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(f.x - 20, f.y - 36, 40, 5);
    ctx.fillStyle = PALETTE.alert;
    ctx.fillRect(f.x - 20, f.y - 36, 40 * f.spotted, 5);
  } else if (f.state === 'search') {
    ctx.fillStyle = '#fff3d6';
    ctx.fillText('WHERE DID IT GO?', f.x, f.y - 40);
  }
  ctx.textAlign = 'left';
}

export { drawObstacle as paintObstacle, drawCorn as paintCorn, drawKnife as paintKnife };

export function drawExitGate(ctx, stage, timeMs) {
  const e = stage.exit;
  const pulse = 0.7 + 0.3 * Math.sin(timeMs / 240);
  ctx.fillStyle = `rgba(46, 160, 67, ${0.25 * pulse})`;
  ctx.fillRect(e.x - 8, e.y - 8, e.w + 16, e.h + 16);
  ctx.fillStyle = '#2ea043';
  ctx.fillRect(e.x, e.y, 8, e.h);
  ctx.fillRect(e.x + e.w - 8, e.y, 8, e.h);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EXIT', e.x + e.w / 2, e.y + e.h / 2 - 4);
  ctx.font = '10px sans-serif';
  ctx.fillText('FOREST', e.x + e.w / 2, e.y + e.h / 2 + 10);
  ctx.textAlign = 'left';
  // Arrow pointing the way.
  ctx.fillStyle = `rgba(255, 243, 214, ${pulse})`;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('➤', e.x - 30, e.y + e.h / 2 + 8);
}

// ---- HUD -----------------------------------------------------------------
export function drawHud(ctx, hud) {
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.hudHeight);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${hud.score}`, 16, 24);
  ctx.font = '16px sans-serif';
  ctx.fillText(`DIST ${Math.floor(hud.distance)}m`, 16, 46);
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(hud.stageName, 300, 24);
  ctx.font = '14px sans-serif';
  ctx.fillStyle = hud.alert > 0.5 ? PALETTE.alert : PALETTE.cream;
  ctx.fillText(hud.alert > 0.5 ? '⚠ SPOTTED!' : hud.hidden ? 'HIDDEN IN THE HAY' : 'Stay out of sight…', 300, 46);
  // Lives as hearts.
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#ff5a6e';
  ctx.fillText('♥'.repeat(hud.lives) + '♡'.repeat(Math.max(0, 3 - hud.lives)), 620, 26);
  // Stamina bar.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(620, 36, 120, 8);
  ctx.fillStyle = '#7fd4ff';
  ctx.fillRect(620, 36, 120 * (hud.stamina / 100), 8);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = '12px sans-serif';
  ctx.fillText('SPRINT (Shift)', 748, 44);
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(hud.muted ? 'M: sound OFF' : 'M: sound ON', VIEW.width - 14, 46);
  ctx.textAlign = 'left';
}

// ---- Screens ---------------------------------------------------------------
function panel(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(20, 14, 6, 0.78)';
  roundRect(ctx, 130, 84, VIEW.width - 260, VIEW.height - 168, 18);
  ctx.fill();
  ctx.strokeStyle = accent || '#e3b93c';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText(title, VIEW.width / 2, 150);
  ctx.font = '17px sans-serif';
  let y = 196;
  for (const line of lines) {
    ctx.fillText(line, VIEW.width / 2, y);
    y += 28;
  }
  ctx.textAlign = 'left';
  return y;
}

export function drawTitle(ctx) {
  panel(
    ctx,
    '🦃 GOBBLE DASH',
    [
      "Thanksgiving is coming — and YOU are the main course.",
      'Outrun Farmer Gus, dodge the carving knives,',
      'hide in the haystacks, grab the corn, and reach the forest!',
      '',
      'MOVE  WASD / Arrows / Click to walk      SPRINT  Shift',
      'HIDE  stand inside a haystack      M  mute',
      '',
      '▶  Press ENTER or CLICK to start your escape!',
    ],
    '#e3b93c',
  );
}

export function drawStageClear(ctx, stageName, score) {
  panel(ctx, 'STAGE CLEAR!', [`${stageName} — you slipped away!`, `Score: ${score}`, '', '▶  Press ENTER or CLICK for the next stage'], '#2ea043');
}

export function drawCaught(ctx, score, distance, best) {
  panel(
    ctx,
    'CAUGHT!',
    [
      'Farmer Gus got you. The oven was already preheating…',
      `Score: ${score}    Distance: ${Math.floor(distance)}m`,
      `Best score: ${best}`,
      '',
      '▶  Press R or CLICK to try escaping again',
    ],
    PALETTE.alert,
  );
}

export function drawEscaped(ctx, score, distance, best) {
  panel(
    ctx,
    'YOU ESCAPED! 🎉',
    [
      'Through the kitchen, past the knives — free at last!',
      'No turkey dinner this Thanksgiving. Gobble gobble!',
      `Final score: ${score}    Distance: ${Math.floor(distance)}m`,
      `Best score: ${best}`,
      '',
      '▶  Press R or CLICK to run again',
    ],
    '#2ea043',
  );
}

export function drawBanner(ctx, text, sub) {
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20, 14, 6, 0.7)';
  roundRect(ctx, VIEW.width / 2 - 260, 96, 520, 76, 12);
  ctx.fill();
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(text, VIEW.width / 2, 128);
  ctx.font = '16px sans-serif';
  ctx.fillText(sub, VIEW.width / 2, 156);
  ctx.textAlign = 'left';
}
