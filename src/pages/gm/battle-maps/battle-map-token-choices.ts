import { BestiaryApi, listStatBlocks } from '@app/api/bestiary.api';
import { PlayersApi } from '@app/api/rpg.api';

import type { TokenChoice } from './BattleMapEditor';
import { footprint } from './battle-map-geometry';

export async function loadTokenChoices(): Promise<{ choices: TokenChoice[]; incomplete: boolean }> {
  const [roster, creatures, sheets] = await Promise.allSettled([
    PlayersApi.list(),
    BestiaryApi.list(),
    listStatBlocks(),
  ]);
  const statBlocks = new Map(
    (sheets.status === 'fulfilled' ? sheets.value : []).map((row) => [row.monsterId, row.blocks]),
  );
  const players = (roster.status === 'fulfilled' ? roster.value : [])
    .filter((player) => player.visible)
    .map((player) => ({
      value: 'player-' + player.id,
      label: player.name,
      name: player.name,
      playerId: player.id,
      size: 1,
    }));
  const monsters = (creatures.status === 'fulfilled' ? creatures.value : []).flatMap((monster) => {
    const variants = statBlocks.get(monster.id) ?? [];
    if (!variants.length) {
      return [
        {
          value: 'monster-' + monster.id,
          label: monster.name,
          name: monster.name,
          monsterId: monster.id,
          size: 1,
        },
      ];
    }
    return variants.map((block, index) => ({
      value: 'monster-' + monster.id + '-' + index,
      label: variants.length > 1 ? `${monster.name} (${block.label})` : monster.name,
      name: monster.name,
      monsterId: monster.id,
      size: footprint(block.size),
    }));
  });
  return {
    choices: [...players, ...monsters],
    incomplete: [roster, creatures, sheets].some((item) => item.status === 'rejected'),
  };
}
