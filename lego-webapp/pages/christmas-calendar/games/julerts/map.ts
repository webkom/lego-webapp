import { around, distance, pick, rand, shuffle } from '../engine/math';
import type { Resource } from './data';
import type { Vec } from '../engine/math';

export const WIDTH = 1600;
export const HEIGHT = 960;

const MARGIN = 35;
const AMOUNTS: Record<Resource, number> = { wood: 150, gold: 300 };

export type ResourceNode = Vec & {
  id: number;
  resource: Resource;
  amount: number;
};
export type Ice = Vec & { radius: number };
export type GameMap = { bases: Vec[]; nodes: ResourceNode[]; ice: Ice[] };

const flip =
  (flipX: boolean, flipY: boolean) =>
  <T extends Vec>(point: T): T => ({
    ...point,
    x: flipX ? WIDTH - point.x : point.x,
    y: flipY ? HEIGHT - point.y : point.y,
  });

const HALVES = [flip(false, false), flip(true, true)];
const QUARTERS = [...HALVES, flip(true, false), flip(false, true)];

/** Every part of the map is a copy of the first one, so it is fair */
export const createMap = (players: number): GameMap => {
  const parts = players > 2 ? QUARTERS : HALVES;
  const bottom = players > 2 ? HEIGHT / 2 - 15 : HEIGHT - MARGIN;
  const base = {
    x: rand(170, 340),
    y: players > 2 ? rand(140, 200) : rand(170, HEIGHT - 170),
  };
  const nodes: ResourceNode[] = [];

  const addNodes = (
    resource: Resource,
    count: number,
    center: Vec,
    spread: number,
  ) => {
    let added = 0;
    for (let attempt = 0; attempt < 200 && added < count; attempt++) {
      const at = around(center, rand(0, Math.PI * 2), rand(0, spread));
      const isFree =
        at.x > MARGIN &&
        at.y > MARGIN &&
        at.y < bottom &&
        at.x < WIDTH / 2 - 15 &&
        distance(at, base) > 110 &&
        nodes.every((node) => distance(node, at) > 30);
      if (!isFree) continue;
      const id = nodes.length;
      parts.forEach((part, i) =>
        nodes.push({
          ...part(at),
          id: id + i,
          resource,
          amount: AMOUNTS[resource],
        }),
      );
      added++;
    }
  };

  // Every base has a forest and some gold nearby, in different directions
  const nearby = Array.from({ length: 36 }, (_, i) =>
    around(base, (i / 36) * Math.PI * 2, 175),
  ).filter(({ x, y }) => x > 80 && y > 80 && y < bottom - 45);
  const forest = pick(nearby);
  addNodes('wood', 10, forest, 75);
  addNodes(
    'gold',
    2,
    pick(nearby.filter((p) => distance(p, forest) > 150)),
    40,
  );

  // Further out there is more to fight over
  for (let i = 0; i < 8 / parts.length; i++) {
    const center = { x: rand(420, 740), y: rand(80, bottom - 45) };
    addNodes('wood', 6, center, 70);
  }
  for (let i = 0; i < 4 / parts.length; i++) {
    const center = { x: rand(480, 760), y: rand(80, bottom - 45) };
    addNodes('gold', 2, center, 45);
  }

  const ice = Array.from({ length: 6 / parts.length }, () => ({
    x: rand(380, 780),
    y: rand(80, bottom - 45),
    radius: rand(60, 120),
  })).flatMap((lake) => parts.map((part) => part(lake)));

  return { bases: shuffle(parts.map((part) => part(base))), nodes, ice };
};
