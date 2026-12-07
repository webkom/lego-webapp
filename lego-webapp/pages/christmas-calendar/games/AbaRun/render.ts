import { ABAKU_PALETTE } from '~/pages/christmas-calendar/games/IceTower/iceTowerSprites';
import {
  APOTHEM,
  DEATH_PAUSE,
  HEIGHT,
  LAND_TIME,
  LEVELS,
  TILE,
  WIDTH,
  sideAngle,
} from './game';
import type { Game } from './game';

// Kameraet står litt bak og over kua og ser inn i tunnelen
const BEHIND = 2.4;
const CAMERA_HEIGHT = 1.1;
const FOCAL = 200;
const NEAR = 0.25;
const VIEW_ROWS = 46;
const CENTER_Y = HEIGHT * 0.4;
const COW_SIZE = 0.55;
const INSET = 0.04;
const FINISH_ROWS = 6;
const BANNER_TIME = 2.2;
const SPACE = '#05030d';

// Abaku sett bakfra: horn, ører og en liten hale, men ikke noe ansikt
const BACK_ROWS = [
  '..W..........W..',
  '..WH........HW..',
  '...WH......HW...',
  '..RRRRRRRRRRRR..',
  '.DRRRRRRRRRRRRD.',
  '.DRRRRRRRRRRRRD.',
  '..RRRRRRRRRRRR..',
  '..RRRRRRRRRRRR..',
  '..DRRRRRRRRRRD..',
  '..RRRRRRRRRRRR..',
  '..RRRRRRRRRRRR..',
  '..DRRRRRRRRRRD..',
  '...DRRRDDRRRD...',
  '..RRRRRDDRRRRR..',
  '...RRRR..RRRR...',
];
const FEET = {
  stand: '...DDD....DDD...',
  left: '...DDD..........',
  right: '..........DDD...',
};
const TAIL: [number, number][] = [
  [7, 12],
  [8, 12],
  [8, 13],
  [9, 14],
];

type Point = { x: number; y: number };
// Stjernene ligger i en vinkel rundt midten og flyr utover når du løper
type Star = { angle: number; radius: number; size: number };
type Dust = Point & { vx: number; vy: number; life: number };

export const createRenderer = (
  ctx: CanvasRenderingContext2D,
  game: Game,
  reducedMotion: boolean,
) => {
  const { tunnel, level, state } = game;
  const levelNumber = LEVELS.indexOf(level) + 1;
  const sideWidth = tunnel.laneWidth * tunnel.lanes;
  const stars: Star[] = Array.from({ length: 110 }, () => ({
    angle: Math.random() * Math.PI * 2,
    radius: 4 + Math.random() * 300,
    size: Math.random() < 0.2 ? 2 : 1,
  }));
  let dust: Dust[] = [];
  let time = 0;
  let wasGrounded = true;

  // Et punkt på side `side`, `s` enheter fra midten av siden, `lift` over den
  const sectionPoint = (side: number, s: number, lift: number): Point => {
    const angle = sideAngle(tunnel, side);
    const r = APOTHEM - lift;
    return {
      x: Math.sin(angle) * r + Math.cos(angle) * s,
      y: -Math.cos(angle) * r + Math.sin(angle) * s,
    };
  };

  // Snu hele tunnelen så veggen kameraet følger havner nederst
  const rotate = (p: Point): Point => {
    const c = Math.cos(state.camera);
    const s = Math.sin(state.camera);
    return { x: p.x * c + p.y * s, y: -p.x * s + p.y * c };
  };

  const laneOffset = (u: number) =>
    (u - Math.floor(u / tunnel.lanes) * tunnel.lanes - tunnel.lanes / 2) *
    tunnel.laneWidth;

  const drawSpace = (dt: number) => {
    const sky = ctx.createRadialGradient(
      WIDTH / 2,
      CENTER_Y,
      10,
      WIDTH / 2,
      CENTER_Y,
      WIDTH * 0.7,
    );
    sky.addColorStop(0, '#1b1036');
    sky.addColorStop(1, SPACE);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const running = state.phase === 'running' && !reducedMotion;
    // Jo lenger ut en stjerne er, jo fortere flyr den: gir følelse av fart
    const rush = running ? game.speed() * 0.09 : 0;
    ctx.strokeStyle = '#ffffff';
    ctx.fillStyle = '#ffffff';
    for (const star of stars) {
      star.radius += star.radius * rush * dt;
      if (star.radius > 320) {
        star.radius = 4 + Math.random() * 20;
        star.angle = Math.random() * Math.PI * 2;
      }
      const angle = star.angle - state.camera;
      const x = WIDTH / 2 + Math.cos(angle) * star.radius;
      const y = CENTER_Y + Math.sin(angle) * star.radius;
      ctx.globalAlpha = Math.min(1, star.radius / 60);
      if (rush) {
        const tail = 1 - rush * 0.06;
        ctx.lineWidth = star.size;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(
          WIDTH / 2 + Math.cos(angle) * star.radius * tail,
          CENTER_Y + Math.sin(angle) * star.radius * tail,
        );
        ctx.stroke();
      } else {
        ctx.fillRect(Math.round(x), Math.round(y), star.size, star.size);
      }
    }
    ctx.globalAlpha = 1;
  };

  const draw = (dt: number) => {
    time += dt;
    const playerSide = game.sideOf(state.u);
    const lane = laneOffset(state.u);
    const player = rotate(sectionPoint(playerSide, lane, state.y));
    const ground = rotate(sectionPoint(playerSide, lane, 0));
    const tilt = -(sideAngle(tunnel, playerSide) - state.camera);
    const camX = player.x * 0.3;
    const camY = -APOTHEM + CAMERA_HEIGHT;
    const camZ = state.z - BEHIND;

    const project = (p: Point, dz: number): Point => ({
      x: WIDTH / 2 + ((p.x - camX) * FOCAL) / dz,
      y: CENTER_Y - ((p.y - camY) * FOCAL) / dz,
    });

    // Kantene til hver bane, rotert én gang per bilde
    const edges = Array.from({ length: tunnel.cols }, (_, col) => {
      const side = Math.floor(col / tunnel.lanes);
      const s0 = (col % tunnel.lanes) * tunnel.laneWidth - sideWidth / 2;
      return [
        rotate(sectionPoint(side, s0 + INSET, 0)),
        rotate(sectionPoint(side, s0 + tunnel.laneWidth - INSET, 0)),
      ];
    });

    const drawPortal = () => {
      const dz = tunnel.rows * TILE - camZ;
      if (dz > VIEW_ROWS * TILE || dz < NEAR) return;
      const corners = Array.from({ length: tunnel.sides }, (_, side) =>
        project(rotate(sectionPoint(side, -sideWidth / 2, 0)), dz),
      );
      const center = project({ x: 0, y: 0 }, dz);
      const pulse = 0.75 + 0.25 * Math.sin(time * 5);
      const glow = ctx.createRadialGradient(
        center.x,
        center.y,
        0,
        center.x,
        center.y,
        (APOTHEM * FOCAL * 1.4) / dz,
      );
      glow.addColorStop(0, `rgba(255, 245, 200, ${pulse})`);
      glow.addColorStop(0.6, `rgba(255, 207, 58, ${0.7 * pulse})`);
      glow.addColorStop(1, 'rgba(255, 140, 30, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      corners.forEach((p, i) =>
        i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y),
      );
      ctx.closePath();
      ctx.fill();
    };

    const drawRow = (row: number) => {
      if (row < 0 || row >= tunnel.rows) return;
      const near = row * TILE + INSET - camZ;
      const far = (row + 1) * TILE - INSET - camZ;
      if (far < NEAR) return;
      const dz0 = Math.max(near, NEAR);
      const fog = Math.max(0, 1 - (near + far) / 2 / (VIEW_ROWS * TILE)) ** 1.3;
      const finish = row >= tunnel.rows - FINISH_ROWS;
      const hue = finish ? 45 : level.hue;
      const saturation = finish ? 90 : 35;
      for (let col = 0; col < tunnel.cols; col++) {
        if (!tunnel.tiles[row * tunnel.cols + col]) continue;
        const side = Math.floor(col / tunnel.lanes);
        const [a, b] = edges[col];
        const p1 = project(a, dz0);
        const p2 = project(b, dz0);
        const p3 = project(b, far);
        const p4 = project(a, far);
        const light =
          (side % 2 ? 34 : 44) + ((col + row) % 2 ? 4 : 0) + (finish ? 14 : 0);
        ctx.fillStyle = `hsl(${hue} ${saturation}% ${4 + light * fog}%)`;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.lineTo(p3.x, p3.y);
        ctx.lineTo(p4.x, p4.y);
        ctx.closePath();
        ctx.fill();
        // Lys kant mot kameraet, som de glødende flisene i Run
        if (fog > 0.35) {
          ctx.strokeStyle = `hsl(${hue} ${saturation + 20}% ${
            10 + (light + 22) * fog
          }%)`;
          ctx.lineWidth = Math.max(1, (0.05 * FOCAL) / dz0);
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
      }
    };

    const drawCow = () => {
      const foot = project(player, BEHIND);
      const px = (COW_SIZE / 16) * (FOCAL / BEHIND);

      if (state.y > 0.05) {
        const shadow = project(ground, BEHIND);
        const size = Math.max(0.3, 1 - state.y / 2);
        ctx.save();
        ctx.translate(shadow.x, shadow.y);
        ctx.rotate(tilt);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 6 * px * size, 1.6 * px * size, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const running = state.phase === 'running' && state.grounded;
      const stride = Math.floor(state.runTime * 10) % 2;
      const feet = !running ? FEET.stand : stride ? FEET.left : FEET.right;
      const bob = running ? stride * 0.5 : 0;

      // Klem ved landing, strekk i luften
      const squash = state.landed / LAND_TIME;
      const scaleX = 1 + squash * 0.25 - (state.vy > 2 ? 0.08 : 0);
      const scaleY = 1 - squash * 0.2 + (state.vy > 2 ? 0.1 : 0);

      ctx.save();
      ctx.translate(foot.x, foot.y);
      ctx.rotate(tilt);
      if (state.phase === 'dead') {
        const fall = 1 - state.timer / DEATH_PAUSE;
        ctx.rotate(fall * 9);
        ctx.scale(1 - fall * 0.7, 1 - fall * 0.7);
      }
      ctx.scale(scaleX, scaleY);
      const pixel = (c: number, r: number, color: string) => {
        ctx.fillStyle = color;
        ctx.fillRect((c - 8) * px, (r - 16 - bob) * px, px + 0.5, px + 0.5);
      };
      [...BACK_ROWS, feet].forEach((line, r) => {
        for (let c = 0; c < line.length; c++) {
          const color = ABAKU_PALETTE[line[c]];
          if (color) pixel(c, r, color);
        }
      });
      for (const [c, r] of TAIL) pixel(c, r, ABAKU_PALETTE.D);
      ctx.restore();
    };

    const drawDust = () => {
      if (state.grounded && !wasGrounded && state.landed > 0) {
        const at = project(ground, BEHIND);
        for (let i = 0; i < 10; i++) {
          dust.push({
            ...at,
            vx: (Math.random() - 0.5) * 90,
            vy: -Math.random() * 40,
            life: 0.4,
          });
        }
      }
      wasGrounded = state.grounded;
      ctx.fillStyle = `hsl(${level.hue} 40% 80%)`;
      dust = dust.filter((d) => {
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.vy += 120 * dt;
        d.life -= dt;
        ctx.globalAlpha = Math.max(0, d.life / 0.4);
        ctx.fillRect(d.x, d.y, 2, 2);
        return d.life > 0;
      });
      ctx.globalAlpha = 1;
    };

    const drawHud = () => {
      const progress = Math.min(1, state.z / (tunnel.rows * TILE));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.fillRect(12, 10, WIDTH - 24, 5);
      ctx.fillStyle = '#ffcf3a';
      ctx.fillRect(12, 10, (WIDTH - 24) * progress, 5);
      ctx.font = 'bold 9px monospace';
      ctx.textBaseline = 'top';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`Fall: ${state.deaths}`, WIDTH - 12, 20);

      // Navnet på tunnelen vises i starten av hvert forsøk
      if (state.phase === 'running' && state.runTime < BANNER_TIME) {
        ctx.globalAlpha = Math.min(1, (BANNER_TIME - state.runTime) * 2);
        ctx.textAlign = 'center';
        ctx.font = 'bold 10px monospace';
        ctx.fillStyle = '#ffcf3a';
        ctx.fillText(`NIVÅ ${levelNumber}`, WIDTH / 2, 28);
        if (level.name) {
          ctx.font = 'bold 14px monospace';
          ctx.fillStyle = '#000000';
          ctx.fillText(level.name, WIDTH / 2 + 1, 41);
          ctx.fillStyle = '#ffffff';
          ctx.fillText(level.name, WIDTH / 2, 40);
        }
        ctx.globalAlpha = 1;
      }

      // Skjermen mørkner mens kua driver ut i verdensrommet
      if (state.phase === 'dead') {
        ctx.globalAlpha = Math.min(1, (1 - state.timer / DEATH_PAUSE) * 1.3);
        ctx.fillStyle = SPACE;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        ctx.globalAlpha = 1;
      }
    };

    drawSpace(dt);
    drawPortal();
    const playerRow = Math.floor(state.z / TILE);
    const firstRow = Math.floor(camZ / TILE);
    for (let row = playerRow + VIEW_ROWS; row > playerRow; row--) drawRow(row);
    drawRow(playerRow);
    drawCow();
    for (let row = playerRow - 1; row >= firstRow; row--) drawRow(row);
    drawDust();
    drawHud();
  };

  return { draw };
};
