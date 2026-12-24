import { useEffect, useRef } from 'react';
import { BUILDING_IDS } from './rules';
import { play } from './sound';
import type { World } from './world';

const snapshot = (world: World) => {
  const farms = world.me?.farms ?? [];
  const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
  return {
    levels: sum(farms.flatMap((f) => BUILDING_IDS.map((id) => f[id]))),
    farms: farms.length,
    decor: sum(farms.map((f) => f.decor.length)),
    batches: farms.flatMap((f) => f.queue.map((b) => `${f.id} ${b.from}`)),
    raids: world.raids.map((r) => r.id),
    incoming: world.incoming.map((r) => r.id),
    report: world.me?.reports[0],
    chat: world.chat.at(-1),
    teamChat: world.teamChat.at(-1),
  };
};

/** Plays a sound when something has happened since the last look */
export const useSounds = (world: World | null, on: boolean) => {
  const before = useRef<ReturnType<typeof snapshot> | null>(null);

  useEffect(() => {
    if (!world || !on) {
      before.current = null;
      return;
    }
    const old = before.current;
    const now = snapshot(world);
    before.current = now;
    if (!old) return;
    const added = <T>(list: T[], had: T[]) =>
      list.some((id) => !had.includes(id));

    if (added(now.incoming, old.incoming)) play('alarm');
    if (now.farms > old.farms || now.levels > old.levels) play('build');
    if (now.decor > old.decor) play('decor');
    if (added(now.batches, old.batches)) play('train');
    if (added(now.raids, old.raids)) play('send');
    if (now.report && now.report.id !== old.report?.id) {
      const { kind, loot } = now.report;
      if (kind === 'milk' || (kind === 'raid' && loot)) play('milk');
      else if (kind === 'scout' || kind === 'caught') play('note');
    }
    if (now.chat && now.chat.id !== old.chat?.id) play('chat');
    if (now.teamChat && now.teamChat.id !== old.teamChat?.id) play('chat');
  });
};
