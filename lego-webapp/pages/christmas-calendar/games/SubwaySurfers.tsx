import { useEffect, useRef } from 'react';
import abakusBall from '~/assets/abakus-ball.png';
import aron from '~/pages/christmas-calendar/assets/aron.png';
import pils from '~/pages/christmas-calendar/assets/pils.png';
import pizzaBox from '~/pages/christmas-calendar/assets/pizza-box.png';

const CANVAS_WIDTH = 800;
const MOBILE_CANVAS_WIDTH = 400;
const MOBILE_BREAKPOINT = 600;
const CANVAS_HEIGHT = 300;
const GROUND_Y = 280;
const GROUND_THICKNESS = 3;

const GRAVITY = 500;
const JUMP_SPEED = -300;

const PLAYER_X = 30;
const PLAYER_RADIUS = 25;
const STANDING_Y = GROUND_Y - PLAYER_RADIUS * 2;

const POINTS_PER_SECOND = 50;
const RESTART_DELAY_MS = 400;
const MAX_DT = 0.05;

const SPEED_RAMP_SECONDS = 60;
const MAX_SPEED_FACTOR = 2;
const BASE_SPAWN_INTERVAL = 2;

const COLLIDER_SPEED = 300;

const FRAME_THICKNESS = 10;
const FRAME_COLOR = '#8b5a2b';
const FRAME_EDGE_COLOR = '#5c3a1a';
const BEAD_RADIUS = 8;
const BEAD_SPACING = 17;
const BEAD_MARGIN = 6;
const DECORATION_ALPHA = 0.4;
const ABAKUS_RODS = [
  { y: 65, left: 5, right: 2 },
  { y: 105, left: 3, right: 4 },
];

const ARON_SCORE = 1000;
const COMPLETION_SCORE = 1000;

type Rect = { x: number; y: number; width: number; height: number };

const circleHitsRect = (
  cx: number,
  cy: number,
  r: number,
  rect: Rect,
): boolean => {
  const nearestX = Math.max(rect.x, Math.min(cx, rect.x + rect.width));
  const nearestY = Math.max(rect.y, Math.min(cy, rect.y + rect.height));
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy < r * r;
};

const drawAbakusRods = (
  ctx: CanvasRenderingContext2D,
  worldWidth: number,
  rodColor: string,
  beadColor: string,
) => {
  ctx.save();
  ctx.globalAlpha = DECORATION_ALPHA;
  for (const rod of ABAKUS_RODS) {
    ctx.fillStyle = rodColor;
    ctx.fillRect(
      FRAME_THICKNESS,
      rod.y - 1,
      worldWidth - FRAME_THICKNESS * 2,
      2,
    );

    ctx.fillStyle = beadColor;
    const edge = FRAME_THICKNESS + BEAD_MARGIN + BEAD_RADIUS;
    for (let i = 0; i < rod.left; i++) {
      ctx.beginPath();
      ctx.arc(edge + i * BEAD_SPACING, rod.y, BEAD_RADIUS, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < rod.right; i++) {
      ctx.beginPath();
      ctx.arc(
        worldWidth - edge - i * BEAD_SPACING,
        rod.y,
        BEAD_RADIUS,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }
  ctx.restore();
};

const drawAbakusFrame = (ctx: CanvasRenderingContext2D, worldWidth: number) => {
  ctx.fillStyle = FRAME_COLOR;
  ctx.fillRect(0, 0, worldWidth, FRAME_THICKNESS);
  ctx.fillRect(0, CANVAS_HEIGHT - FRAME_THICKNESS, worldWidth, FRAME_THICKNESS);
  ctx.fillRect(0, 0, FRAME_THICKNESS, CANVAS_HEIGHT);
  ctx.fillRect(worldWidth - FRAME_THICKNESS, 0, FRAME_THICKNESS, CANVAS_HEIGHT);

  ctx.strokeStyle = FRAME_EDGE_COLOR;
  ctx.lineWidth = 2;
  ctx.strokeRect(
    FRAME_THICKNESS,
    FRAME_THICKNESS,
    worldWidth - FRAME_THICKNESS * 2,
    CANVAS_HEIGHT - FRAME_THICKNESS * 2,
  );
};

type ColliderKind = 'ground' | 'air' | 'aron';
type Collider = Rect & { speed: number; kind: ColliderKind };

const loadImage = (src: string) => {
  const image = new Image();
  image.src = src;
  return image;
};

const spawnGroundCollider = (x: number): Collider => {
  return {
    x,
    y: GROUND_Y - 65,
    width: 24,
    height: 65,
    speed: COLLIDER_SPEED,
    kind: 'ground',
  };
};
const spawnAirCollider = (x: number): Collider => {
  return {
    x,
    y: GROUND_Y - 114,
    width: 56,
    height: 49,
    speed: COLLIDER_SPEED,
    kind: 'air',
  };
};

const spawnAronCollider = (x: number): Collider => {
  return {
    x,
    y: GROUND_Y - 70,
    width: 54,
    height: 70,
    speed: COLLIDER_SPEED,
    kind: 'aron',
  };
};

type Props = {
  onComplete?: () => void;
};

const SubwaySurfers = ({ onComplete }: Props) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Kept in a ref so the game loop (set up once) always calls the latest one
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const avatar = loadImage(abakusBall);
    const colliderImages: Record<ColliderKind, HTMLImageElement> = {
      ground: loadImage(pils),
      air: loadImage(pizzaBox),
      aron: loadImage(aron),
    };

    let worldWidth = CANVAS_WIDTH;

    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      const { width } = canvas.getBoundingClientRect();
      worldWidth =
        width < MOBILE_BREAKPOINT ? MOBILE_CANVAS_WIDTH : CANVAS_WIDTH;
      canvas.style.aspectRatio = `${worldWidth} / ${CANVAS_HEIGHT}`;
      canvas.width = width * ratio;
      canvas.height = ((width * CANVAS_HEIGHT) / worldWidth) * ratio;
      const scale = canvas.width / worldWidth;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.imageSmoothingQuality = 'high';
    };
    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);

    const restartText = window.matchMedia('(pointer: coarse)').matches
      ? 'Trykk for å starte på nytt'
      : 'Trykk mellomrom for å starte på nytt';

    const player = { y: 0, vy: 0, angle: 0 };

    let score = 0;
    let colliders: Collider[] = [spawnGroundCollider(worldWidth)];
    let gameOver = false;
    let gameOverTime = 0;
    let frameId = 0;
    let previousTimeStamp: number | null = null;
    let timeSinceColliderSpawn: number = 0;
    let airWasLastSpawned = false;
    let aronSpawned = false;
    let completionReported = false;

    const update = (dt: number) => {
      if (gameOver) return;
      timeSinceColliderSpawn += dt;
      player.vy += GRAVITY * dt;
      player.y += player.vy * dt;
      if (player.y >= STANDING_Y) {
        player.vy = 0;
        player.y = STANDING_Y;
      }
      score += POINTS_PER_SECOND * dt;
      if (!completionReported && score >= COMPLETION_SCORE) {
        completionReported = true;
        onCompleteRef.current?.();
      }

      const secondsSurvived = score / POINTS_PER_SECOND;
      const speedFactor = Math.min(
        1 + secondsSurvived / SPEED_RAMP_SECONDS,
        MAX_SPEED_FACTOR,
      );
      const speedScale = worldWidth / CANVAS_WIDTH;

      const groundSpeed = COLLIDER_SPEED * speedScale * speedFactor;
      player.angle =
        (player.angle + (groundSpeed / PLAYER_RADIUS) * dt) % (Math.PI * 2);

      if (timeSinceColliderSpawn >= BASE_SPAWN_INTERVAL / speedFactor) {
        spawnObject();
        timeSinceColliderSpawn = 0;
      }

      for (const collider of colliders) {
        collider.x -= collider.speed * speedScale * speedFactor * dt;
        if (collider.x + collider.width < 0) {
          colliders = colliders.filter((c) => c !== collider);
        }
        if (
          circleHitsRect(
            PLAYER_X + PLAYER_RADIUS,
            player.y + PLAYER_RADIUS,
            PLAYER_RADIUS,
            collider,
          )
        ) {
          gameOver = true;
          gameOverTime = performance.now();
        }
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, worldWidth, CANVAS_HEIGHT);

      const styles = getComputedStyle(canvas);
      const foreground = styles.getPropertyValue('--lego-font-color').trim();
      const red = styles.getPropertyValue('--lego-red-color').trim();

      drawAbakusRods(ctx, worldWidth, foreground, red);

      ctx.fillStyle = foreground;
      ctx.fillRect(0, GROUND_Y, worldWidth, GROUND_THICKNESS);

      for (const collider of colliders) {
        const image = colliderImages[collider.kind];
        if (image.complete && image.naturalWidth > 0) {
          ctx.drawImage(
            image,
            collider.x,
            collider.y,
            collider.width,
            collider.height,
          );
        } else {
          ctx.fillRect(collider.x, collider.y, collider.width, collider.height);
        }
      }

      ctx.save();
      ctx.translate(PLAYER_X + PLAYER_RADIUS, player.y + PLAYER_RADIUS);
      ctx.rotate(player.angle);
      ctx.beginPath();
      ctx.arc(0, 0, PLAYER_RADIUS, 0, Math.PI * 2);
      if (avatar.complete && avatar.naturalWidth > 0) {
        ctx.clip();
        ctx.drawImage(
          avatar,
          -PLAYER_RADIUS,
          -PLAYER_RADIUS,
          PLAYER_RADIUS * 2,
          PLAYER_RADIUS * 2,
        );
      } else {
        ctx.fillStyle = red;
        ctx.fill();
      }
      ctx.restore();

      drawAbakusFrame(ctx, worldWidth);

      ctx.fillStyle = foreground;
      ctx.font = '16px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(
        `POENG: ${Math.floor(score / 10) * 10}`,
        worldWidth - 30,
        38,
      );

      if (gameOver) {
        ctx.font = '32px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('DU TAPTE', worldWidth / 2, CANVAS_HEIGHT / 2);

        ctx.font = '16px sans-serif';
        ctx.fillText(restartText, worldWidth / 2, CANVAS_HEIGHT / 2 + 30);
      }
    };

    const tick = (timeStamp: number) => {
      frameId = requestAnimationFrame(tick);
      if (previousTimeStamp === null) {
        previousTimeStamp = timeStamp;
        return;
      }
      const dt = Math.min((timeStamp - previousTimeStamp) / 1000, MAX_DT);
      previousTimeStamp = timeStamp;

      update(dt);
      draw();
    };

    const handleAction = (isRepeat: boolean) => {
      if (gameOver) {
        const waitedLongEnough =
          performance.now() - gameOverTime > RESTART_DELAY_MS;
        if (!isRepeat && waitedLongEnough) {
          resetGame();
        }
        return;
      }
      if (player.y >= STANDING_Y) {
        player.vy = JUMP_SPEED;
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        handleAction(e.repeat);
      }
    };

    const onPointerDown = () => {
      handleAction(false);
    };

    const resetGame = () => {
      player.y = 0;
      player.vy = 0;
      player.angle = 0;
      colliders = [spawnGroundCollider(worldWidth)];
      gameOver = false;
      timeSinceColliderSpawn = 0;
      score = 0;
      airWasLastSpawned = false;
      aronSpawned = false;
    };

    const spawnObject = () => {
      if (!aronSpawned && score >= ARON_SCORE) {
        colliders.push(spawnAronCollider(worldWidth));
        aronSpawned = true;
        airWasLastSpawned = false;
        return;
      }
      if (airWasLastSpawned) {
        colliders.push(spawnGroundCollider(worldWidth));
        airWasLastSpawned = false;
      } else if (Math.random() > 0.3) {
        colliders.push(spawnGroundCollider(worldWidth));
      } else {
        colliders.push(spawnAirCollider(worldWidth));
        airWasLastSpawned = true;
      }
    };

    const onVisibilityChange = () => {
      previousTimeStamp = null;
    };

    window.addEventListener('keydown', onKeyDown);
    canvas.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('visibilitychange', onVisibilityChange);
    frameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('keydown', onKeyDown);
      canvas.removeEventListener('pointerdown', onPointerDown);
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  return (
    <div>
      <canvas
        ref={canvasRef}
        style={{
          width: '100%',
          aspectRatio: `${CANVAS_WIDTH} / ${CANVAS_HEIGHT}`,
          display: 'block',
          touchAction: 'manipulation',
          userSelect: 'none',
          WebkitTapHighlightColor: 'transparent',
        }}
      />
    </div>
  );
};

export default SubwaySurfers;
