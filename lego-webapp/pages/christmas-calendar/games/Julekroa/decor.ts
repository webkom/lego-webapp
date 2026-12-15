/*
 * Julepynten du kan kjøpe i julebutikken mellom dagene.
 * Pynten gir bare bonus når den står ute i kroa, ikke når den ligger på lageret.
 */

import { isOutfit, outfitById } from './outfits';
import type { OutfitId, Worn } from './outfits';

export type DecorId =
  | 'juletre'
  | 'krans'
  | 'stjerne'
  | 'adventsstake'
  | 'reinsdyr'
  | 'nisse'
  | 'plakat'
  | 'pepperkakehus'
  | 'bord'
  | 'stol'
  | 'julehjerte'
  | 'readmeramme'
  | 'readmestabel'
  | 'readmestativ'
  | 'konsoll';

// patience = gjestene venter lenger, tips = mer tips per gjest
export type BonusKind = 'patience' | 'tips';

export type Decor = {
  id: DecorId;
  name: string;
  about: string;
  price: number;
  // Prosent bonus. Noen ting gir både ventetid og tips
  bonus: Partial<Record<BonusKind, number>>;
  // Hvor stor tingen er i kroa, i piksler
  width: number;
  height: number;
  // Henger på veggen, eller står på gulvet inntil veggen
  place: 'wall' | 'floor';
};

export const DECOR: Decor[] = [
  {
    id: 'julehjerte',
    name: 'Flettet julehjerte',
    about: 'Flettet av rødt og hvitt papir. Henger fint på veggen.',
    price: 25,
    bonus: { tips: 3 },
    width: 40,
    height: 52,
    place: 'wall',
  },
  {
    id: 'plakat',
    name: 'Julebordsplakat',
    about: 'Reklame for Abakus julebord. Gjestene leser mens de venter.',
    price: 30,
    bonus: { patience: 3 },
    width: 66,
    height: 86,
    place: 'wall',
  },
  {
    id: 'stol',
    name: 'Stol',
    about: 'Noe å sitte på mens maten steker.',
    price: 40,
    bonus: { patience: 3 },
    width: 50,
    height: 82,
    place: 'floor',
  },
  {
    id: 'stjerne',
    name: 'Adventsstjerne',
    about: 'Lyser i vinduet, som i alle norske hjem.',
    price: 50,
    bonus: { patience: 5 },
    width: 54,
    height: 80,
    place: 'wall',
  },
  {
    id: 'krans',
    name: 'Julekrans',
    about: 'Grønn krans med rød sløyfe. Passer perfekt på døra.',
    price: 60,
    bonus: { patience: 5 },
    width: 60,
    height: 66,
    place: 'wall',
  },
  {
    id: 'adventsstake',
    name: 'Adventsstake',
    about: 'Sju elektriske lys i en bue. Uten den er det ikke jul.',
    price: 80,
    bonus: { tips: 5 },
    width: 96,
    height: 66,
    place: 'wall',
  },
  {
    id: 'pepperkakehus',
    name: 'Pepperkakehus',
    about: 'Lukter så godt at gjestene blir rausere.',
    price: 90,
    bonus: { tips: 5 },
    width: 72,
    height: 70,
    place: 'floor',
  },
  {
    id: 'bord',
    name: 'Bord med juleduk',
    about: 'Rødrutete duk og et lite telys.',
    price: 100,
    bonus: { patience: 5 },
    width: 110,
    height: 74,
    place: 'floor',
  },
  {
    id: 'juletre',
    name: 'Juletre',
    about: 'Med stjerne på toppen og kuler i Abakus-farger.',
    price: 150,
    bonus: { tips: 8 },
    width: 80,
    height: 110,
    place: 'floor',
  },
  {
    id: 'nisse',
    name: 'Fjøsnisse',
    about: 'Husk å sette ut grøt, ellers blir han sur.',
    price: 180,
    bonus: { tips: 10 },
    width: 64,
    height: 92,
    place: 'floor',
  },
  {
    id: 'reinsdyr',
    name: 'Reinsdyr',
    about: 'Stort reinsdyr med lys i geviret. Kyrne elsker det.',
    price: 200,
    bonus: { patience: 10 },
    width: 110,
    height: 110,
    place: 'floor',
  },
  {
    id: 'readmestabel',
    name: 'Stabel med readme',
    about: 'Gamle utgaver av readme. Perfekt lesestoff i køen.',
    price: 35,
    bonus: { patience: 2 },
    width: 50,
    height: 40,
    place: 'floor',
  },
  {
    id: 'readmeramme',
    name: 'Innrammet readme',
    about: 'Juleutgaven av readme, med nissen i snøkula, i gullramme.',
    price: 70,
    bonus: { patience: 4 },
    width: 58,
    height: 64,
    place: 'wall',
  },
  {
    id: 'readmestativ',
    name: 'readme-stativ',
    about: 'Et helt stativ med readme. Ingen merker at de venter.',
    price: 130,
    bonus: { patience: 7 },
    width: 62,
    height: 96,
    place: 'floor',
  },
  {
    id: 'konsoll',
    name: 'Switch med TV',
    about:
      'Kyrne spiller smash mens de venter, lett å glemme hvor lang tid maten tar da.',
    price: 450,
    bonus: { patience: 12, tips: 12 },
    width: 120,
    height: 104,
    place: 'floor',
  },
];

export const decorById = (id: DecorId) =>
  DECOR.find((decor) => decor.id === id) ?? DECOR[0];

// x er midten av tingen og y er bunnen, begge i prosent av kroa
export type Placed = { id: DecorId; x: number; y: number };

export type Shop = {
  money: number;
  owned: DecorId[];
  placed: Placed[];
  // Klær og frisyrer til Abaku: det du eier, og det han har på seg nå
  wardrobe: OutfitId[];
  worn: Worn;
};

export type Bonus = { patience: number; tips: number };

// Summen av bonusene til alt som står ute, som desimaltall (0.05 = 5 %)
export const bonusOf = (placed: Placed[]): Bonus => {
  const bonus = { patience: 0, tips: 0 };
  for (const { id } of placed) {
    const extra = decorById(id).bonus;
    bonus.patience += (extra.patience ?? 0) / 100;
    bonus.tips += (extra.tips ?? 0) / 100;
  }
  return bonus;
};

export const percent = (value: number) => `+${Math.round(value * 100)} %`;

/*
 * Rutenettet du plasserer pynten i. Alt måles i piksler fra nede til
 * venstre i kroa, som er SCENE_H høy (se .scene i CSS-en). Bredden varierer
 * med skjermen, så x lagres i prosent.
 */
export const SCENE_H = 380;
// Bredden vi regner med når vi ikke vet hvor bred skjermen er
const NOMINAL_W = 820;

const percentY = (px: number) => (px / SCENE_H) * 100;
const stepsBetween = (from: number, to: number, step: number) =>
  Array.from(
    { length: Math.floor((to - from) / step) + 1 },
    (_, i) => from + i * step,
  );

// Veggen: rader fra rett over gulvlista og helt opp under girlanderen,
// med 4 % mellom hver kolonne. Hvor høyt en ting kan henge avhenger av
// hvor høy den er
const WALL_BOTTOM = 172;
const WALL_TOP = 368;
// 32 piksler mellom radene, de samme radene som før (172, 204, 236 ...)
const WALL_STEP = 32;
// Gulvet: helt inntil veggen, og to rader litt lenger ut fra den.
// Gangen foran disken og døra holdes fortsatt fri
const FLOOR_ROWS = [140, 122, 104];
// Gulvpynten må stå helt mellom disken og døra, så gjestene kommer seg forbi
const FLOOR_LEFT = 36;
const FLOOR_RIGHT = 79;

// Steder på veggen der det ikke kan henge noe: skiltet og Abaku bak disken
const BLOCKED = [
  { left: 3, right: 31, bottom: 300, top: 360 },
  { left: 0, right: 37, bottom: 0, top: 200 },
  { left: 6, right: 24, bottom: 0, top: 292 },
];

export type Slot = { x: number; y: number };

export const slotsFor = (id: DecorId): Slot[] => {
  const { place, height } = decorById(id);
  const rows =
    place === 'wall'
      ? stepsBetween(WALL_BOTTOM, WALL_TOP - height, WALL_STEP)
      : FLOOR_ROWS;
  const cols =
    place === 'wall' ? stepsBetween(4, 96, 4) : stepsBetween(30, 86, 2);
  return rows.flatMap((row) => cols.map((x) => ({ x, y: percentY(row) })));
};

// Rektangelet tingen tar opp, i piksler
const box = ({ id, x, y }: Placed, width: number) => {
  const decor = decorById(id);
  const left = (x / 100) * width - decor.width / 2;
  const bottom = (y / 100) * SCENE_H;
  return {
    left,
    right: left + decor.width,
    bottom,
    top: bottom + decor.height,
  };
};

const overlaps = (
  a: { left: number; right: number; bottom: number; top: number },
  b: { left: number; right: number; bottom: number; top: number },
) =>
  a.left < b.right - 2 &&
  b.left < a.right - 2 &&
  a.bottom < b.top - 2 &&
  b.bottom < a.top - 2;

// Kan tingen stå akkurat her, når de andre tingene står der de står?
export const fits = (item: Placed, others: Placed[], width = NOMINAL_W) => {
  const decor = decorById(item.id);
  const me = box(item, width);
  if (me.left < 0 || me.right > width) return false;
  if (decor.place === 'wall') {
    if (me.top > WALL_TOP) return false;
    const blocked = BLOCKED.some((b) =>
      overlaps(me, {
        left: (b.left / 100) * width,
        right: (b.right / 100) * width,
        bottom: b.bottom,
        top: b.top,
      }),
    );
    if (blocked) return false;
  } else if (
    me.left < (FLOOR_LEFT / 100) * width ||
    me.right > (FLOOR_RIGHT / 100) * width
  ) {
    return false;
  }
  // Ting på gulvet kan stå foran hverandre, men ikke i samme rad
  return others.every((other) => {
    const them = decorById(other.id);
    if (them.place !== decor.place) return true;
    if (decor.place === 'floor' && Math.abs(other.y - item.y) > 1) return true;
    return !overlaps(me, box(other, width));
  });
};

// Den ledige ruta nærmest der du slipper (x i prosent, y i prosent fra bunnen)
export const nearestSlot = (
  id: DecorId,
  at: Slot,
  others: Placed[],
  width: number,
) => {
  let best: Slot | null = null;
  let bestDistance = Infinity;
  for (const slot of slotsFor(id)) {
    if (!fits({ id, ...slot }, others, width)) continue;
    const distance = Math.hypot(
      ((slot.x - at.x) / 100) * width,
      ((slot.y - at.y) / 100) * SCENE_H,
    );
    if (distance < bestDistance) {
      best = slot;
      bestDistance = distance;
    }
  }
  return best;
};

const SHOP_KEY = 'abakus-julekro-butikk';
export const EMPTY_SHOP: Shop = {
  money: 0,
  owned: [],
  placed: [],
  wardrobe: [],
  worn: {},
};

// Gammel eller ødelagt lagring skal ikke krasje spillet
const isDecor = (id: unknown): id is DecorId =>
  DECOR.some((decor) => decor.id === id);

export const loadShop = (): Shop => {
  try {
    const raw = window.localStorage.getItem(SHOP_KEY);
    if (!raw) return EMPTY_SHOP;
    const data = JSON.parse(raw) as Partial<Shop>;
    const owned = (data.owned ?? []).filter(isDecor);
    const wardrobe = (data.wardrobe ?? []).filter(isOutfit);
    // Bare klær du faktisk eier, og på riktig plass
    const worn: Worn = {};
    for (const [slot, id] of Object.entries(data.worn ?? {})) {
      if (
        isOutfit(id) &&
        wardrobe.includes(id) &&
        outfitById(id).slot === slot
      ) {
        worn[outfitById(id).slot] = id;
      }
    }
    return {
      wardrobe,
      worn,
      money: Math.max(0, Math.round(Number(data.money) || 0)),
      owned,
      // Pynt som ikke følger rutenettet (fra en eldre versjon) går på lageret
      placed: (data.placed ?? []).reduce<Placed[]>((kept, p) => {
        const ok =
          isDecor(p.id) &&
          owned.includes(p.id) &&
          !kept.some((k) => k.id === p.id) &&
          slotsFor(p.id).some(
            (slot) =>
              Math.abs(slot.x - p.x) < 0.01 && Math.abs(slot.y - p.y) < 0.01,
          ) &&
          fits(p, kept);
        return ok ? [...kept, p] : kept;
      }, []),
    };
  } catch {
    return EMPTY_SHOP;
  }
};

export const saveShop = (shop: Shop) => {
  try {
    window.localStorage.setItem(SHOP_KEY, JSON.stringify(shop));
  } catch {
    // Ingen lagring, da forsvinner pynten når du lukker siden
  }
};
