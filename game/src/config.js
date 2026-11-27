// Gobble Dash: Turkey's Great Escape — configuration.
// One place for every tunable number: canvas, speeds, stages, scoring.
export const GAME_TITLE = "Gobble Dash: Turkey's Great Escape";

export const VIEW = { width: 960, height: 540, hudHeight: 56 };

export const TURKEY = {
  radius: 18,
  walkSpeed: 235,
  sprintSpeed: 330,
  sprintDrain: 34, // stamina per second while sprinting
  sprintRegen: 22, // stamina per second while not sprinting
  maxStamina: 100,
  invulnerableMs: 1800, // after being caught, brief grace period
  turnSpeed: 14,
};

export const FARMER = {
  radius: 20,
  patrolSpeed: 95,
  chaseSpeed: 205,
  sprintSpeed: 265, // when the turkey is fully spotted
  searchSpeed: 130,
  sightRange: 250,
  catchRange: 30,
  loseSightMs: 1400, // how long the farmer remembers the last seen spot
};

export const SCORE = {
  corn: 10,
  goldenCorn: 50,
  distancePerMetre: 1,
  stageClear: 250,
  hideBonus: 25, // first time the farmer loses you in a haystack, per stage
  escapeBonus: 1000,
};

// Stage definitions: the escape runs farmyard -> barnyard -> kitchen.
export const STAGES = [
  {
    name: 'Stage 1 — The Farmyard',
    subtitle: 'Thanksgiving morning. Slip past Farmer Gus and reach the gate!',
    farmerSpeed: 1.0,
    knifeIntervalMs: 2600,
    knifeCount: 1,
    cornCount: 9,
    haystacks: 3,
    fences: 4,
    oven: false,
    exitLabel: 'TO THE BARNYARD',
  },
  {
    name: 'Stage 2 — The Barnyard',
    subtitle: 'Gus is on to you. The knives are falling faster now.',
    farmerSpeed: 1.12,
    knifeIntervalMs: 1900,
    knifeCount: 2,
    cornCount: 10,
    haystacks: 3,
    fences: 5,
    oven: false,
    exitLabel: 'TO THE KITCHEN',
  },
  {
    name: 'Stage 3 — The Kitchen',
    subtitle: 'The oven is preheating! Dodge the knives, dodge the oven, RUN!',
    farmerSpeed: 1.25,
    knifeIntervalMs: 1400,
    knifeCount: 3,
    cornCount: 11,
    haystacks: 2,
    fences: 4,
    oven: true,
    exitLabel: 'TO FREEDOM',
  },
];

export const PALETTE = {
  grass: '#7da95c',
  grassDark: '#6b9a4e',
  dirt: '#c9a06a',
  fence: '#8a5a2b',
  hay: '#e3b93c',
  hayDark: '#c99b22',
  barnRed: '#a63a2e',
  oven: '#4a4a52',
  ovenGlow: '#ff7a2f',
  turkeyBody: '#8b5a2b',
  turkeyWing: '#6e4520',
  turkeyHead: '#f2e3c6',
  turkeyWattle: '#d92b2b',
  farmerShirt: '#3a6ea5',
  farmerOveralls: '#2f4f6e',
  farmerSkin: '#f0c8a0',
  farmerHat: '#e8c33c',
  knifeBlade: '#dfe6ee',
  knifeHandle: '#5a2d0c',
  corn: '#ffd23e',
  hudBg: 'rgba(20, 16, 8, 0.82)',
  cream: '#fff3d6',
  alert: '#e63946',
};
