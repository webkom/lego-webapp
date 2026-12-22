import type { SaveData, UpgradeId, Upgrades } from './types';

export const STORAGE_KEY = 'abakua-melkeveien-v1';

export type UpgradeMeta = {
  id: UpgradeId;
  name: string;
  maxLevel: number;
  costs: number[];
  desc: (level: number) => string;
};

export const UPGRADE_LIST: UpgradeMeta[] = [
  {
    id: 'milk',
    name: 'Melke-kanon',
    maxLevel: 5,
    costs: [120, 320, 680, 1200],
    desc: (lv) =>
      [
        'Enkel melkestråle',
        'Litt raskere melkesprut',
        'Større melkedråpe',
        'Dobbel rett melkestråle',
        'Helmelk-kanon (maks)',
      ][Math.min(4, Math.max(0, lv - 1))],
  },
  {
    id: 'rocket',
    name: 'Melkerakett',
    maxLevel: 4,
    costs: [150, 400, 850],
    desc: (lv) =>
      [
        'Vanlig rakett og trampoline',
        '30% lengre rakett og propell',
        '60% kraft og flere raketter',
        'Skummende turbo-rakett',
      ][Math.min(3, Math.max(0, lv - 1))],
  },
  {
    id: 'magnet',
    name: 'Kule-magnet',
    maxLevel: 4,
    costs: [120, 340, 720],
    desc: (lv) =>
      [
        'Samler kuler ved berøring',
        'Drar inn kuler i nærheten',
        'Sterk magnet og flere kuler',
        'Dobbel kule-sjanse',
      ][Math.min(3, Math.max(0, lv - 1))],
  },
  {
    id: 'shield',
    name: 'Krem-boble',
    maxLevel: 3,
    costs: [220, 580],
    desc: (lv) =>
      [
        'Ingen start-boble',
        'Start med 1 boble, fyller melkeflasken raskere',
        'Start med 2 bobler, fyller melkeflasken enda raskere',
      ][Math.min(2, Math.max(0, lv - 1))],
  },
  {
    id: 'jump',
    name: 'Fløte-sprett',
    maxLevel: 4,
    costs: [150, 380, 800],
    desc: (lv) =>
      [
        'Standard sprett',
        '10% høyere hopp',
        '20% høyere hopp og fart',
        'Maks høyde og kontroll',
      ][Math.min(3, Math.max(0, lv - 1))],
  },
];

export const DEFAULT_UPGRADES: Upgrades = {
  milk: 1,
  rocket: 1,
  magnet: 1,
  shield: 1,
  jump: 1,
};

export const DEFAULT_SAVE: SaveData = {
  abakuler: 0,
  bestHeight: 0,
  bossesBeaten: 0,
  won: false,
  tutorialDone: false,
  upgrades: { ...DEFAULT_UPGRADES },
};

export const upgradeCost = (
  id: UpgradeId,
  currentLevel: number,
): number | null => {
  const meta = UPGRADE_LIST.find((u) => u.id === id);
  if (!meta || currentLevel >= meta.maxLevel) return null;
  return meta.costs[currentLevel - 1] ?? null;
};

export const countAffordableUpgrades = (save: SaveData): number =>
  UPGRADE_LIST.filter((u) => {
    const cost = upgradeCost(u.id, save.upgrades[u.id]);
    return cost !== null && save.abakuler >= cost;
  }).length;

export const loadSave = (): SaveData => {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_SAVE, upgrades: { ...DEFAULT_UPGRADES } };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE, upgrades: { ...DEFAULT_UPGRADES } };
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const bestHeight = Math.max(0, Number(parsed.bestHeight) || 0);
    const won = Boolean(parsed.won);
    return {
      abakuler: Math.max(0, Number(parsed.abakuler) || 0),
      bestHeight,
      bossesBeaten: Math.max(0, Number(parsed.bossesBeaten) || 0),
      won,
      tutorialDone:
        typeof parsed.tutorialDone === 'boolean'
          ? parsed.tutorialDone
          : won || bestHeight >= 300,
      upgrades: {
        milk: Math.min(5, Math.max(1, Number(parsed.upgrades?.milk) || 1)),
        rocket: Math.min(4, Math.max(1, Number(parsed.upgrades?.rocket) || 1)),
        magnet: Math.min(4, Math.max(1, Number(parsed.upgrades?.magnet) || 1)),
        shield: Math.min(3, Math.max(1, Number(parsed.upgrades?.shield) || 1)),
        jump: Math.min(4, Math.max(1, Number(parsed.upgrades?.jump) || 1)),
      },
    };
  } catch {
    return { ...DEFAULT_SAVE, upgrades: { ...DEFAULT_UPGRADES } };
  }
};

export const persistSave = (save: SaveData) => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // ignore storage errors
  }
};
