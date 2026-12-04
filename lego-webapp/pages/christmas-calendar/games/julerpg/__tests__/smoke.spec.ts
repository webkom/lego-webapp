import { describe, expect, it } from 'vitest';
import { createCharacter } from '../character';
import { SPAWN } from '../data';
import { Game } from '../game';
import type { Relay } from '../relay';

class RelayStub {
  connected = false;
  onMessage = () => {};
  onStatus = () => {};
  onServer = () => {};
  join() {}
  leave() {}
  send() {}
  set() {}
  push() {}
  get() {}
  close() {}
}

describe('julerpg simulation', () => {
  it('runs the world and the mecha raid without throwing', () => {
    const game = new Game(
      1,
      'Test',
      createCharacter('tank', '#d1201b', 'none'),
      new RelayStub() as unknown as Relay,
    );
    let now = performance.now() / 1000;
    for (let i = 0; i < 100; i++) {
      now += 0.05;
      game.update(0.05, now);
    }
    expect(game.region.id).toBe('town');

    const bam = game.bams[0];
    game.x = bam.x - 60;
    game.y = bam.y;
    game.aim = { x: bam.x, y: bam.y };
    for (let i = 0; i < 100; i++) {
      now += 0.05;
      game.update(0.05, now);
      if (i % 10 === 0) game.useSkill('primary', now);
    }
    expect(game.bams.length).toBeGreaterThan(0);

    game.x = SPAWN.x;
    game.y = SPAWN.y;
    game.startRaid(now, 'mecha');
    for (let i = 0; i < 400; i++) {
      now += 0.05;
      game.update(0.05, now);
    }
    expect(game.raid?.kind).toBe('mecha');
  });
});
