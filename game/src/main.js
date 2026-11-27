// Gobble Dash — game loop and state machine.
// States: title -> playing -> stageClear -> playing ... -> escaped | caught.
// The loop is fixed-step logic on requestAnimationFrame; rendering is canvas 2D.
// ?shot=title|play|caught|escaped&seed=N jumps straight to a state so the
// game's own code can render screenshots of itself.
import { VIEW, STAGES, SCORE, FARMER, TURKEY, GAME_TITLE } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { buildStage } from './world.js';
import { createTurkey, updateTurkey } from './turkey.js';
import { createFarmer, updateFarmer } from './farmer.js';
import {
  drawGround,
  paintObstacle,
  paintCorn,
  paintKnife,
  drawExitGate,
  drawTurkey,
  drawFarmer,
  drawHud,
  drawTitle,
  drawStageClear,
  drawCaught,
  drawEscaped,
  drawBanner,
} from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
document.title = GAME_TITLE;

const input = createInput(canvas);
const audio = createAudio();
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261127);

const game = {
  state: 'title', // title | playing | stageClear | caught | escaped
  stageIndex: 0,
  stage: null,
  turkey: null,
  farmer: null,
  score: 0,
  lives: 3,
  best: Number(localStorage.getItem('gobbleDashBest') || 0),
  banner: null, // {text, sub, untilMs}
  knifeId: 0,
  hideBonusGiven: false,
  ovenHurtUntilMs: 0,
  lastMs: 0,
};

function startRun() {
  game.score = 0;
  game.lives = 3;
  game.stageIndex = 0;
  loadStage(0);
  game.state = 'playing';
  audio.unlock();
  audio.gobble();
}

function loadStage(index) {
  game.stage = buildStage(index, seed);
  game.turkey = createTurkey(game.stage.spawn);
  game.farmer = createFarmer(game.stage);
  game.hideBonusGiven = false;
  game.banner = { text: game.stage.def.name, sub: game.stage.def.subtitle, untilMs: performance.now() + 2600 };
}

function nextStage() {
  game.score += SCORE.stageClear;
  audio.stageClear();
  game.stageIndex += 1;
  if (game.stageIndex >= STAGES.length) {
    endEscaped();
    return;
  }
  loadStage(game.stageIndex);
  game.state = 'playing';
}

function endCaught() {
  game.state = 'caught';
  audio.caught();
  saveBest();
}

function endEscaped() {
  game.score += SCORE.escapeBonus;
  game.state = 'escaped';
  audio.escaped();
  saveBest();
}

function saveBest() {
  if (game.score > game.best) {
    game.best = game.score;
    try {
      localStorage.setItem('gobbleDashBest', String(game.best));
    } catch (err) {
      // Storage may be unavailable; the best score just does not persist.
    }
  }
}

function loseLife(reason) {
  game.lives -= 1;
  audio.caught();
  game.turkey.invulnerableUntilMs = performance.now() + TURKEY.invulnerableMs;
  game.turkey.x = game.stage.spawn.x;
  game.turkey.y = game.stage.spawn.y;
  game.farmer = createFarmer(game.stage);
  input.clearMoveTarget();
  game.banner = { text: reason, sub: 'One life down — run!', untilMs: performance.now() + 1800 };
  if (game.lives <= 0) endCaught();
}

function spawnKnives() {
  const stage = game.stage;
  stage.knifeTimerMs -= 16;
  if (stage.knifeTimerMs > 0) return;
  stage.knifeTimerMs = stage.def.knifeIntervalMs;
  for (let i = 0; i < stage.def.knifeCount; i++) {
    const tx = game.turkey.x + (Math.random() - 0.5) * 260;
    const x = Math.max(40, Math.min(VIEW.width - 40, tx));
    stage.knives.push({
      id: game.knifeId++,
      x,
      y: VIEW.height - 30,
      startY: VIEW.hudHeight - 40,
      ageMs: 0,
      fallMs: 850,
      hit: false,
    });
  }
  audio.knifeWhistle();
}

function updatePlaying(dtMs, nowMs) {
  const stage = game.stage;
  const turkey = game.turkey;

  const moved = updateTurkey(turkey, input, stage, dtMs, nowMs);
  const dist = updateFarmer(game.farmer, turkey, stage, dtMs, nowMs, {
    spotted() {
      audio.spotted();
    },
    lostTrail() {
      if (!game.hideBonusGiven && turkey.hidden) {
        game.hideBonusGiven = true;
        game.score += SCORE.hideBonus;
      }
      audio.gobble();
    },
  });

  // Corn pickup.
  for (const c of stage.corn) {
    if (c.taken) continue;
    if (Math.hypot(c.x - turkey.x, c.y - turkey.y) < turkey.r + c.r) {
      c.taken = true;
      game.score += c.golden ? SCORE.goldenCorn : SCORE.corn;
      if (c.golden) audio.goldenPickup();
      else audio.pickup();
    }
  }

  // Falling knives.
  spawnKnives();
  for (const k of stage.knives) {
    k.ageMs += dtMs;
    if (!k.hit && k.ageMs >= k.fallMs) {
      k.hit = true;
      audio.thud();
      if (Math.hypot(k.x - turkey.x, k.y - turkey.y) < turkey.r + 12 && nowMs >= turkey.invulnerableUntilMs) {
        loseLife('SLICED BY A CARVING KNIFE!');
        return;
      }
    }
  }
  stage.knives = stage.knives.filter((k) => k.ageMs < k.fallMs + 700);

  // The oven burns (stage 3).
  if (moved.oven && nowMs >= game.ovenHurtUntilMs && nowMs >= turkey.invulnerableUntilMs) {
    game.ovenHurtUntilMs = nowMs + 1200;
    loseLife('BURNED BY THE OVEN!');
    return;
  }

  // Farmer catches the turkey.
  if (dist < FARMER.catchRange + turkey.r - 8 && nowMs >= turkey.invulnerableUntilMs) {
    loseLife('CAUGHT BY FARMER GUS!');
    return;
  }

  // Reached the exit gate: bank the distance run as score.
  const e = stage.exit;
  if (turkey.x > e.x - 10 && turkey.y > e.y - 10 && turkey.y < e.y + e.h + 10) {
    game.score += Math.floor(turkey.distanceRun);
    game.state = 'stageClear';
    audio.stageClear();
  }
}

function drawWorld(nowMs) {
  const stage = game.stage;
  drawGround(ctx, stage, nowMs);
  for (const o of stage.obstacles) paintObstacle(ctx, o, nowMs);
  drawExitGate(ctx, stage, nowMs);
  for (const c of stage.corn) paintCorn(ctx, c, nowMs);
  for (const k of stage.knives) paintKnife(ctx, k);
  if (game.turkey) drawTurkey(ctx, game.turkey, nowMs);
  if (game.farmer) drawFarmer(ctx, game.farmer, nowMs);
}

function draw(nowMs) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (game.state === 'title') {
    if (!game.stage) game.stage = buildStage(0, seed);
    drawWorld(nowMs);
    drawTitle(ctx);
    return;
  }
  drawWorld(nowMs);
  if (game.state === 'playing' || game.state === 'stageClear') {
    drawHud(ctx, {
      score: game.score,
      distance: game.turkey.distanceRun,
      lives: game.lives,
      stageName: game.stage.def.name,
      alert: game.farmer.spotted,
      hidden: game.turkey.hidden,
      stamina: game.turkey.stamina,
      muted: audio.muted,
    });
  }
  if (game.banner && nowMs < game.banner.untilMs && game.state === 'playing') {
    drawBanner(ctx, game.banner.text, game.banner.sub);
  }
  if (game.state === 'stageClear') {
    drawStageClear(ctx, game.stage.def.name, game.score);
  } else if (game.state === 'caught') {
    drawCaught(ctx, game.score, game.turkey.distanceRun, game.best);
  } else if (game.state === 'escaped') {
    drawEscaped(ctx, game.score, game.turkey.distanceRun, game.best);
  }
}

function loop(nowMs) {
  const dtMs = Math.min(50, game.lastMs ? nowMs - game.lastMs : 16);
  game.lastMs = nowMs;
  const clicked = input.consumeClick();

  if (game.state === 'title') {
    if (input.pressed('Enter') || clicked) startRun();
  } else if (game.state === 'playing') {
    updatePlaying(dtMs, nowMs);
  } else if (game.state === 'stageClear') {
    if (input.pressed('Enter') || clicked) nextStage();
  } else if (game.state === 'caught' || game.state === 'escaped') {
    if (input.pressed('KeyR') || clicked) startRun();
  }

  draw(nowMs);
  requestAnimationFrame(loop);
}

// Mute toggle and audio unlock on first gesture.
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM') audio.toggleMute();
  if (e.code === 'Enter' || e.code === 'Space') audio.unlock();
});
window.addEventListener('pointerdown', () => audio.unlock(), { once: true });

// Screenshot states: render a fixed moment of the real game for the dossier.
function applyShotParam() {
  const shot = params.get('shot');
  if (!shot) return;
  loadStage(0);
  if (shot === 'title') {
    game.state = 'title';
  } else if (shot === 'play') {
    game.state = 'playing';
    // Pose a lively mid-run moment: turkey mid-field, farmer chasing, a knife falling.
    game.turkey.x = 430;
    game.turkey.y = 320;
    game.farmer.x = 300;
    game.farmer.y = 300;
    game.farmer.state = 'chase';
    game.farmer.spotted = 1;
    game.score = 340;
    game.turkey.distanceRun = 126;
    game.stage.knives.push({
      id: 1, x: 560, y: 480, startY: VIEW.hudHeight - 40, ageMs: 500, fallMs: 850, hit: false,
    });
  } else if (shot === 'caught') {
    game.state = 'caught';
    game.lives = 0;
    game.score = 520;
    game.best = 520;
    game.turkey.distanceRun = 214;
    game.turkey.x = 430;
    game.turkey.y = 320;
    game.farmer.x = 460;
    game.farmer.y = 320;
  } else if (shot === 'escaped') {
    game.state = 'escaped';
    game.score = 2140;
    game.best = 2140;
    game.turkey.x = 880;
    game.turkey.y = 270;
    game.turkey.distanceRun = 812;
  }
  game.lastMs = 0;
}

applyShotParam();
requestAnimationFrame(loop);
