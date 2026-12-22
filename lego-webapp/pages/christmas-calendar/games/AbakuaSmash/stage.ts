export const WORLD_W = 1280;
export const WORLD_H = 720;

export const STAGE_CENTER_X = 640;
export const MAIN_FLOOR_Y = 530;
export const MAIN_STAGE_W = 780;
export const MAIN_STAGE_LEFT = STAGE_CENTER_X - MAIN_STAGE_W / 2; // 250
export const MAIN_STAGE_RIGHT = STAGE_CENTER_X + MAIN_STAGE_W / 2; // 1030
export const MAIN_STAGE_THICKNESS = 56;

// Default blast zones (larger maps extend these via StageDef.blast)
export const BLAST_LEFT = -360;
export const BLAST_RIGHT = WORLD_W + 360; // 1640
export const BLAST_TOP = -340;
export const BLAST_BOTTOM = WORLD_H + 290; // 1010

export const FIGHTER_W = 46;
export const FIGHTER_H = 60;

export type MapId =
  | 'battlefield'
  | 'flat'
  | 'twin'
  | 'grand'
  | 'moving_islands'
  | 'train'
  | 'ship'
  | 'bridge';

export type Platform = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  solid: boolean;
  vx?: number;
  vy?: number;
  motion?: {
    axis: 'x' | 'y';
    amp: number;
    speed: number;
    phase: number;
  };
  /** Train car visual role on Juleekspressen (Spirit Tracks style) */
  trainPart?: 'engine' | 'car' | 'caboose' | 'roof';
};

export type LedgePoint = {
  x: number;
  y: number;
  side: -1 | 1;
  on?: string;
  inner?: boolean;
};

export type BlastBounds = {
  left: number;
  right: number;
  top: number;
  bottom: number;
};

export type StageDef = {
  id: MapId;
  name: string;
  mainLeft: number;
  mainRight: number;
  mainWidth: number;
  mainFloorY: number;
  mainThickness: number;
  minZoom: number;
  blast: BlastBounds;
  isMovingTrain?: boolean;
  tracksY?: number;
  waterY?: number;
  platforms: Platform[];
  ledges: LedgePoint[];
};

const STANDARD_BLAST: BlastBounds = {
  left: BLAST_LEFT,
  right: BLAST_RIGHT,
  top: BLAST_TOP,
  bottom: BLAST_BOTTOM,
};

const LARGE_BLAST: BlastBounds = {
  left: -580,
  right: WORLD_W + 580, // 1860
  top: -430,
  bottom: WORLD_H + 360, // 1080
};

const makeStandardMain = (): Platform => ({
  id: 'main',
  x: MAIN_STAGE_LEFT,
  y: MAIN_FLOOR_Y,
  w: MAIN_STAGE_W,
  h: MAIN_STAGE_THICKNESS,
  solid: true,
});

const STANDARD_LEDGES: LedgePoint[] = [
  { x: MAIN_STAGE_LEFT, y: MAIN_FLOOR_Y, side: -1 },
  { x: MAIN_STAGE_RIGHT, y: MAIN_FLOOR_Y, side: 1 },
];

const WAVES = { axis: 'y' as const, amp: 7, speed: 0.03, phase: 0 };

export const SWIM_LIMIT = 300;
export const BRIDGE_HP = 70;
export const BRIDGE_CRACK_FRAMES = 45;
export const BRIDGE_DOWN_FRAMES = 480;

// Everything the sea does follows the match clock, so host and guests always agree
const SEA_CYCLE = 5400;
const SHOT_INTERVAL = 65;
const SHOT_COUNT = 13;
const PIRATES_FROM = 4200;
export const SHOT_FLIGHT = 70;
export const LAND_X = 1046;

const envelope = (t: number, from: number, to: number, ramp: number) => {
  const k = Math.max(0, Math.min(1, (t - from) / ramp, (to - t) / ramp));
  return k * k * (3 - 2 * k);
};

export const stormLevel = (frame: number) =>
  envelope(frame % SEA_CYCLE, 900, 1980, 120);

export const landLevel = (frame: number) =>
  envelope(frame % SEA_CYCLE, 2340, 3960, 240);

export const pirateProgress = (frame: number) => {
  const t = ((frame % SEA_CYCLE) - PIRATES_FROM) / 1100;
  return t > 0 && t < 1 ? t : null;
};

export type CannonShot = { x: number; age: number };

export const getCannonShots = (frame: number): CannonShot[] => {
  const cycle = Math.floor(frame / SEA_CYCLE);
  const t = (frame % SEA_CYCLE) - PIRATES_FROM - 120;
  return Array.from({ length: SHOT_COUNT }, (_, i) => ({
    x: 270 + (((cycle * SHOT_COUNT + i + 1) * 433) % 720),
    age: t - i * SHOT_INTERVAL,
  })).filter((s) => s.age >= 0 && s.age <= SHOT_FLIGHT);
};

export const isBridgeDown = (timer: number) =>
  timer > 0 && timer <= BRIDGE_DOWN_FRAMES;

export const STAGES: Record<MapId, StageDef> = {
  battlefield: {
    id: 'battlefield',
    name: 'Kamparena',
    mainLeft: MAIN_STAGE_LEFT,
    mainRight: MAIN_STAGE_RIGHT,
    mainWidth: MAIN_STAGE_W,
    mainFloorY: MAIN_FLOOR_Y,
    mainThickness: MAIN_STAGE_THICKNESS,
    minZoom: 0.72,
    blast: STANDARD_BLAST,
    platforms: [
      makeStandardMain(),
      { id: 'plat-left', x: 335, y: 408, w: 170, h: 14, solid: false },
      { id: 'plat-right', x: 775, y: 408, w: 170, h: 14, solid: false },
      { id: 'plat-top', x: 550, y: 296, w: 180, h: 14, solid: false },
    ],
    ledges: STANDARD_LEDGES,
  },
  flat: {
    id: 'flat',
    name: 'Flat bane',
    mainLeft: MAIN_STAGE_LEFT,
    mainRight: MAIN_STAGE_RIGHT,
    mainWidth: MAIN_STAGE_W,
    mainFloorY: MAIN_FLOOR_Y,
    mainThickness: MAIN_STAGE_THICKNESS,
    minZoom: 0.72,
    blast: STANDARD_BLAST,
    platforms: [makeStandardMain()],
    ledges: STANDARD_LEDGES,
  },
  twin: {
    id: 'twin',
    name: 'Tvillingtårn',
    mainLeft: MAIN_STAGE_LEFT - 45,
    mainRight: MAIN_STAGE_RIGHT + 45,
    mainWidth: MAIN_STAGE_W + 90,
    mainFloorY: MAIN_FLOOR_Y,
    mainThickness: MAIN_STAGE_THICKNESS,
    minZoom: 0.68,
    blast: STANDARD_BLAST,
    platforms: [
      {
        id: 'main',
        x: MAIN_STAGE_LEFT - 45,
        y: MAIN_FLOOR_Y,
        w: MAIN_STAGE_W + 90,
        h: MAIN_STAGE_THICKNESS,
        solid: true,
      },
      { id: 'plat-l1', x: 265, y: 420, w: 165, h: 14, solid: false },
      { id: 'plat-l2', x: 315, y: 312, w: 135, h: 14, solid: false },
      { id: 'plat-r1', x: 850, y: 420, w: 165, h: 14, solid: false },
      { id: 'plat-r2', x: 830, y: 312, w: 135, h: 14, solid: false },
      { id: 'plat-mid', x: 565, y: 370, w: 150, h: 14, solid: false },
    ],
    ledges: [
      { x: MAIN_STAGE_LEFT - 45, y: MAIN_FLOOR_Y, side: -1 },
      { x: MAIN_STAGE_RIGHT + 45, y: MAIN_FLOOR_Y, side: 1 },
    ],
  },
  grand: {
    id: 'grand',
    name: 'Storhallen',
    mainLeft: 70,
    mainRight: 1210,
    mainWidth: 1140,
    mainFloorY: 552,
    mainThickness: 62,
    minZoom: 0.58,
    blast: LARGE_BLAST,
    platforms: [
      {
        id: 'main',
        x: 70,
        y: 552,
        w: 1140,
        h: 62,
        solid: true,
      },
      { id: 'grand-l1', x: 150, y: 425, w: 220, h: 14, solid: false },
      { id: 'grand-r1', x: 910, y: 425, w: 220, h: 14, solid: false },
      { id: 'grand-mid', x: 515, y: 395, w: 250, h: 14, solid: false },
      { id: 'grand-top-l', x: 320, y: 278, w: 185, h: 14, solid: false },
      { id: 'grand-top-r', x: 775, y: 278, w: 185, h: 14, solid: false },
    ],
    ledges: [
      { x: 70, y: 552, side: -1 },
      { x: 1210, y: 552, side: 1 },
    ],
  },
  moving_islands: {
    id: 'moving_islands',
    name: 'Sveveøyer',
    mainLeft: 130,
    mainRight: 1150,
    mainWidth: 1020,
    mainFloorY: 548,
    mainThickness: 58,
    minZoom: 0.6,
    blast: LARGE_BLAST,
    platforms: [
      {
        id: 'main',
        x: 130,
        y: 548,
        w: 1020,
        h: 58,
        solid: true,
      },
      {
        id: 'move-left',
        x: 210,
        y: 380,
        w: 185,
        h: 14,
        solid: false,
        motion: { axis: 'y', amp: 76, speed: 0.024, phase: 0 },
      },
      {
        id: 'move-right',
        x: 885,
        y: 380,
        w: 185,
        h: 14,
        solid: false,
        motion: { axis: 'y', amp: 76, speed: 0.024, phase: Math.PI },
      },
      {
        id: 'move-shuttle',
        x: 540,
        y: 300,
        w: 200,
        h: 14,
        solid: false,
        motion: { axis: 'x', amp: 205, speed: 0.018, phase: 0.4 },
      },
    ],
    ledges: [
      { x: 130, y: 548, side: -1 },
      { x: 1150, y: 548, side: 1 },
    ],
  },
  train: {
    id: 'train',
    name: 'Juleekspressen',
    mainLeft: 120,
    mainRight: 1155,
    mainWidth: 1035,
    mainFloorY: 536,
    mainThickness: 58,
    minZoom: 0.6,
    blast: LARGE_BLAST,
    isMovingTrain: true,
    tracksY: 608,
    platforms: [
      // Front Locomotive (solid, steady anchor)
      {
        id: 'train-engine',
        x: 785,
        y: 520,
        w: 365,
        h: 74,
        solid: true,
        trainPart: 'engine',
      },
      // Center Passenger Car (solid)
      {
        id: 'train-car',
        x: 435,
        y: 536,
        w: 336,
        h: 58,
        solid: true,
        trainPart: 'car',
      },
      // Rear Caboose (Spirit Tracks signature: smoothly detaches backward creating a gap, then recouples!)
      {
        id: 'train-caboose',
        x: 110,
        y: 536,
        w: 300,
        h: 58,
        solid: true,
        trainPart: 'caboose',
        motion: { axis: 'x', amp: 95, speed: 0.014, phase: 0 },
      },
      // Passenger Car Roof (pass-through)
      {
        id: 'train-car-roof',
        x: 465,
        y: 416,
        w: 276,
        h: 14,
        solid: false,
        trainPart: 'roof',
      },
      // Caboose Roof (moves in lockstep with detaching caboose!)
      {
        id: 'train-caboose-roof',
        x: 140,
        y: 416,
        w: 240,
        h: 14,
        solid: false,
        trainPart: 'roof',
        motion: { axis: 'x', amp: 95, speed: 0.014, phase: 0 },
      },
      // Overhead drifting winter signal platform sweeping across the train!
      {
        id: 'train-bridge',
        x: 560,
        y: 292,
        w: 210,
        h: 14,
        solid: false,
        motion: { axis: 'x', amp: 290, speed: 0.016, phase: 1.2 },
      },
    ],
    ledges: [
      { x: 110, y: 536, side: -1, on: 'train-caboose' },
      { x: 1150, y: 520, side: 1, on: 'train-engine' },
    ],
  },
  ship: {
    id: 'ship',
    name: 'Sjørøverskuta',
    mainLeft: 230,
    mainRight: 1030,
    mainWidth: 800,
    mainFloorY: 536,
    mainThickness: 96,
    minZoom: 0.6,
    blast: LARGE_BLAST,
    waterY: 620,
    platforms: [
      {
        id: 'ship-deck',
        x: 390,
        y: 536,
        w: 640,
        h: 96,
        solid: true,
        motion: WAVES,
      },
      {
        id: 'ship-stern',
        x: 230,
        y: 492,
        w: 160,
        h: 140,
        solid: true,
        motion: WAVES,
      },
      {
        id: 'ship-yard',
        x: 520,
        y: 408,
        w: 240,
        h: 14,
        solid: false,
        motion: WAVES,
      },
      {
        id: 'ship-nest',
        x: 580,
        y: 288,
        w: 120,
        h: 14,
        solid: false,
        motion: WAVES,
      },
      {
        id: 'ship-rig',
        x: 830,
        y: 424,
        w: 150,
        h: 14,
        solid: false,
        motion: WAVES,
      },
      {
        id: 'ship-land',
        x: LAND_X,
        y: 604,
        w: 1500,
        h: 300,
        solid: true,
      },
      {
        id: 'ship-dinghy',
        x: 30,
        y: 604,
        w: 130,
        h: 14,
        solid: false,
        motion: { axis: 'x', amp: 36, speed: 0.012, phase: 0 },
      },
    ],
    ledges: [
      { x: 230, y: 492, side: -1, on: 'ship-stern' },
      { x: 1030, y: 536, side: 1, on: 'ship-deck' },
    ],
  },
  bridge: {
    id: 'bridge',
    name: 'Juvbrua',
    mainLeft: 60,
    mainRight: 1220,
    mainWidth: 1160,
    mainFloorY: 540,
    mainThickness: 460,
    minZoom: 0.58,
    blast: LARGE_BLAST,
    platforms: [
      { id: 'cliff-left', x: 60, y: 540, w: 340, h: 460, solid: true },
      { id: 'cliff-right', x: 880, y: 540, w: 340, h: 460, solid: true },
      { id: 'bridge', x: 400, y: 540, w: 480, h: 16, solid: true },
      { id: 'rock-left', x: 130, y: 416, w: 180, h: 14, solid: false },
      { id: 'rock-right', x: 970, y: 416, w: 180, h: 14, solid: false },
    ],
    ledges: [
      { x: 60, y: 540, side: -1 },
      { x: 1220, y: 540, side: 1 },
      { x: 400, y: 540, side: 1, inner: true },
      { x: 880, y: 540, side: -1, inner: true },
    ],
  },
};

export const STAGE_LIST: StageDef[] = [
  STAGES.battlefield,
  STAGES.flat,
  STAGES.twin,
  STAGES.grand,
  STAGES.moving_islands,
  STAGES.train,
  STAGES.ship,
  STAGES.bridge,
];

// Compute live platform coordinates and per-second velocities at a given simulation frame
export const getStagePlatforms = (
  stage: StageDef,
  frame: number,
  bridgeTimer = 0,
): Platform[] =>
  stage.platforms
    .filter((p) =>
      p.id === 'bridge'
        ? !isBridgeDown(bridgeTimer)
        : p.id !== 'ship-land' || landLevel(frame) > 0,
    )
    .map((p) => {
      if (p.id === 'ship-land') {
        const at = (f: number) => p.x + (1 - landLevel(f)) * 1000;
        return {
          ...p,
          x: at(frame),
          vx: (at(frame + 1) - at(frame)) * 60,
          vy: 0,
        };
      }
      if (!p.motion) return { ...p, vx: 0, vy: 0 };
      const { axis, speed, phase } = p.motion;
      const rough = p.motion === WAVES ? 1 + stormLevel(frame) * 2 : 1;
      const amp = p.motion.amp * rough;
      const t = frame * speed + phase;
      // On Juleekspressen caboose, bias motion cleanly backward (0..-amp*2) so it never overlaps the middle car!
      if (p.id === 'train-caboose' || p.id === 'train-caboose-roof') {
        const wave = (1 - Math.cos(t)) * 0.5; // 0..1
        const offset = -wave * amp * 1.45;
        const deriv = -0.5 * Math.sin(t) * speed * amp * 1.45 * 60;
        return { ...p, x: p.x + offset, vx: deriv, vy: 0 };
      }
      const offset = Math.sin(t) * amp;
      const vel = Math.cos(t) * amp * speed * 60;
      return axis === 'x'
        ? { ...p, x: p.x + offset, vx: vel, vy: 0 }
        : { ...p, y: p.y + offset, vx: 0, vy: vel };
    });

// Ledges follow the live platform they sit on, and the inner bridge ledges only exist while it is down
export const getStageLedges = (
  stage: StageDef,
  platforms: Platform[],
): LedgePoint[] => {
  const bridgeUp = platforms.some((p) => p.id === 'bridge');
  return stage.ledges
    .filter((l) => !l.inner || !bridgeUp)
    .map((l) => {
      const plat = platforms.find((p) => p.id === l.on);
      return plat
        ? { ...l, x: l.side === -1 ? plat.x : plat.x + plat.w, y: plat.y }
        : l;
    });
};

export const PLATFORMS: Platform[] = STAGES.battlefield.platforms;
export const LEDGES: LedgePoint[] = STAGES.battlefield.ledges;

export const getSpawnPoints = (
  stage: StageDef,
  count: number,
): { x: number; y: number; facing: 1 | -1 }[] => {
  const n = Math.max(2, count);
  const margin = stage.mainWidth > 950 ? 150 : 110;
  const span = stage.mainWidth - margin * 2;
  return Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const x = Math.round(stage.mainLeft + margin + t * span);
    // Align spawn Y with whichever solid surface is underneath X (handles train engine step!)
    const solidUnder = stage.platforms.find(
      (p) => p.solid && x >= p.x && x <= p.x + p.w,
    );
    const y = solidUnder ? solidUnder.y : stage.mainFloorY;
    return {
      x,
      y,
      facing: x <= STAGE_CENTER_X ? 1 : -1,
    };
  });
};

export const SPAWN_POINTS = getSpawnPoints(STAGES.battlefield, 2);

export const RESPAWN_POINT = { x: STAGE_CENTER_X, y: 240 };

export const SLOT_COLORS = [
  '#e21617', // P1 Red
  '#00a8be', // P2 Cyan
  '#2f9e44', // P3 Green
  '#e6a100', // P4 Gold
  '#8d5cdd', // P5 Purple
  '#f67a0b', // P6 Orange
  '#c56f99', // P7 Pink
  '#2482eb', // P8 Blue
];
