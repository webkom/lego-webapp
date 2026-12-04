import type { BuildingKind, Kind, UnitKind } from './data';

/** Numbers that skills multiply */
export type Effect =
  | 'gather'
  | 'carry'
  | 'speed'
  | 'damage'
  | 'armor'
  | 'training'
  | 'walls'
  | 'range'
  | 'heal'
  /** These two do nothing at 1, and more for every whole number above it */
  | 'repair'
  | 'income';

type Bonus = {
  effect: Effect;
  factor: number;
  /** Only affects this kind */
  kind?: Kind;
};

export type Skill = Bonus & {
  name: string;
  description: string;
  /** Learning one of these closes the other */
  next?: Skill[];
};

export type FactionId = 'abalan' | 'abarun' | 'abacava' | 'abacraft';

type Faction = {
  name: string;
  description: string;
  color: string;
  /** One of each type */
  soldiers: [UnitKind, UnitKind, UnitKind];
  special: BuildingKind;
  perk: Bonus;
  skills: Skill;
};

/** The price of the first, second and third skill on the path */
export const SKILL_GOLD = [50, 100, 160];

export const FACTIONS: Record<FactionId, Faction> = {
  abalan: {
    name: 'Abalan',
    description: 'Teknologi. Nissene jobber 20 % raskere',
    color: '#d1201b',
    soldiers: ['robot', 'drone', 'hacker'],
    special: 'mast',
    perk: { effect: 'gather', factor: 1.2 },
    skills: {
      name: 'Automatisering',
      description: 'Nissene jobber 25 % raskere',
      effect: 'gather',
      factor: 1.25,
      next: [
        {
          name: 'Skyen',
          description: 'Du får 2 gull i sekundet',
          effect: 'income',
          factor: 3,
          next: [
            {
              name: 'Droneflåte',
              description: 'Dronene gjør 60 % mer skade',
              effect: 'damage',
              factor: 1.6,
              kind: 'drone',
            },
            {
              name: 'Samlebånd',
              description: 'Alle trenes 50 % raskere',
              effect: 'training',
              factor: 1.5,
            },
          ],
        },
        {
          name: 'Brannmur',
          description: 'Bygninger tar 35 % mindre skade',
          effect: 'walls',
          factor: 0.65,
          next: [
            {
              name: '5G',
              description: 'Alle som skyter, når 30 % lenger',
              effect: 'range',
              factor: 1.3,
            },
            {
              name: 'Titan',
              description: 'Julerobotene tar 40 % mindre skade',
              effect: 'armor',
              factor: 0.6,
              kind: 'robot',
            },
          ],
        },
      ],
    },
  },
  abarun: {
    name: 'Abarun',
    description: 'Fart. Alle trenes 25 % raskere',
    color: '#e07b1a',
    soldiers: ['runner', 'reindeer', 'snowman'],
    special: 'cannon',
    perk: { effect: 'training', factor: 1.25 },
    skills: {
      name: 'Drikkebelte',
      description: 'Nissene bærer 50 % mer',
      effect: 'carry',
      factor: 1.5,
      next: [
        {
          name: 'Intervaller',
          description: 'Alle trenes 40 % raskere',
          effect: 'training',
          factor: 1.4,
          next: [
            {
              name: 'Sluttspurt',
              description: 'Løperne gjør 60 % mer skade',
              effect: 'damage',
              factor: 1.6,
              kind: 'runner',
            },
            {
              name: 'Nye joggesko',
              description: 'Alle går 30 % raskere',
              effect: 'speed',
              factor: 1.3,
            },
          ],
        },
        {
          name: 'Varme votter',
          description: 'Soldatene tar 20 % mindre skade',
          effect: 'armor',
          factor: 0.8,
          next: [
            {
              name: 'Isballer',
              description: 'Snømennene gjør 60 % mer skade',
              effect: 'damage',
              factor: 1.6,
              kind: 'snowman',
            },
            {
              name: 'Høyt smell',
              description: 'Startkanonene når 50 % lenger',
              effect: 'range',
              factor: 1.5,
              kind: 'cannon',
            },
          ],
        },
      ],
    },
  },
  abacava: {
    name: 'Abacava',
    description: 'Fest. Soldatene gjør 15 % mer skade',
    color: '#8e44ad',
    soldiers: ['swordsman', 'goat', 'sprayer'],
    special: 'bar',
    perk: { effect: 'damage', factor: 1.15 },
    skills: {
      name: 'Vorspiel',
      description: 'Alle går 15 % raskere',
      effect: 'speed',
      factor: 1.15,
      next: [
        {
          name: 'Nachspiel',
          description: 'Soldatene gjør 20 % mer skade',
          effect: 'damage',
          factor: 1.2,
          next: [
            {
              name: 'Rambukk',
              description: 'Julebukkene gjør 50 % mer skade',
              effect: 'damage',
              factor: 1.5,
              kind: 'goat',
            },
            {
              name: 'Rist flasken',
              description: 'Cavaspruterne gjør 60 % mer skade',
              effect: 'damage',
              factor: 1.6,
              kind: 'sprayer',
            },
          ],
        },
        {
          name: 'Skål',
          description: 'Soldatene tar 20 % mindre skade',
          effect: 'armor',
          factor: 0.8,
          next: [
            {
              name: 'Gratis inngang',
              description: 'Alle trenes 50 % raskere',
              effect: 'training',
              factor: 1.5,
            },
            {
              name: 'Nattmat',
              description: 'Cavabarene helbreder dobbelt så mye',
              effect: 'heal',
              factor: 2,
              kind: 'bar',
            },
          ],
        },
      ],
    },
  },
  abacraft: {
    name: 'Abacraft',
    description: 'Bygging. Bygninger tar 25 % mindre skade',
    color: '#2c6fbb',
    soldiers: ['miner', 'bear', 'witch'],
    special: 'fortress',
    perk: { effect: 'walls', factor: 0.75 },
    skills: {
      name: 'Jernrustning',
      description: 'Soldatene tar 12 % mindre skade',
      effect: 'armor',
      factor: 0.88,
      next: [
        {
          name: 'Diamantsverd',
          description: 'Soldatene gjør 20 % mer skade',
          effect: 'damage',
          factor: 1.2,
          next: [
            {
              name: 'Bjørnehi',
              description: 'Isbjørnene trenes dobbelt så raskt',
              effect: 'training',
              factor: 2,
              kind: 'bear',
            },
            {
              name: 'Heksegryte',
              description: 'Heksene helbreder dobbelt så mye',
              effect: 'heal',
              factor: 2,
              kind: 'witch',
            },
          ],
        },
        {
          name: 'Redstone',
          description: 'Bygninger reparerer seg selv',
          effect: 'repair',
          factor: 5,
          next: [
            {
              name: 'Utkikkspost',
              description: 'Festningene når 50 % lenger',
              effect: 'range',
              factor: 1.5,
              kind: 'fortress',
            },
            {
              name: 'Gullgruve',
              description: 'Du får 3 gull i sekundet',
              effect: 'income',
              factor: 4,
            },
          ],
        },
      ],
    },
  },
};

export const FACTION_IDS = Object.keys(FACTIONS) as FactionId[];
