import type { BattleMapState, MapToken } from '@app/api/battle-maps.api';
import type { Encounter } from '@app/api/encounters.api';

// theme-isolation-ignore-file The token colors are part of the exported map artwork.
function squares(x: number, y: number, size: number, columns: number) {
  return Array.from({ length: size * size }, (_, i) => (y + Math.floor(i / size)) * columns + x + (i % size));
}

export function importCombatants(
  state: BattleMapState,
  encounter: Encounter,
  monsterSizes: ReadonlyMap<number, number>,
) {
  const tokens = [...state.tokens];
  const occupied = new Set(tokens.flatMap((token) => squares(token.x, token.y, token.size ?? 1, state.columns)));
  const covered = new Set(state.fog ?? []);
  let added = 0;
  let linked = 0;
  let skipped = 0;
  const bound = new Set(tokens.map((token) => token.combatantId));

  for (const combatant of encounter.state.combatants) {
    if (bound.has(combatant.id)) continue;
    const key = combatant.name.trim().toLowerCase();
    const candidates = tokens.filter(
      (token) =>
        !token.combatantId &&
        token.name.trim().toLowerCase() === key &&
        (combatant.kind === 'pc'
          ? token.playerId !== undefined
          : combatant.kind === 'monster'
            ? !!combatant.refId && token.monsterId === combatant.refId
            : token.playerId === undefined && token.monsterId === undefined),
    );
    const sameName = encounter.state.combatants.filter(
      (item) => item.kind === combatant.kind && item.name.trim().toLowerCase() === key,
    );
    if (candidates.length === 1 && sameName.length === 1) {
      const index = tokens.indexOf(candidates[0]);
      tokens[index] = { ...tokens[index], combatantId: combatant.id };
      linked += 1;
      continue;
    }
    const monsterId = combatant.kind === 'monster' ? (combatant.refId ?? undefined) : undefined;
    const size = monsterId ? (monsterSizes.get(monsterId) ?? 1) : 1;
    const position =
      tokens.length < 40 ? findSpace(state, size, occupied, combatant.kind === 'pc' ? covered : undefined) : undefined;
    if (!position) {
      skipped += 1;
      continue;
    }
    const token: MapToken = {
      id: crypto.randomUUID(),
      monsterId,
      combatantId: combatant.id,
      name: combatant.name.trim().slice(0, 80),
      size,
      hidden: combatant.kind !== 'pc',
      color: combatant.kind === 'pc' ? '#37558c' : '#975748',
      ...position,
    };
    tokens.push(token);
    for (const square of squares(token.x, token.y, size, state.columns)) occupied.add(square);
    added += 1;
  }
  return { tokens, added, linked, skipped };
}

function findSpace(state: BattleMapState, size: number, occupied: Set<number>, covered?: Set<number>) {
  let coveredPosition: { x: number; y: number } | undefined;
  for (let y = 0; y + size <= state.rows; y += 1) {
    for (let x = 0; x + size <= state.columns; x += 1) {
      const cells = squares(x, y, size, state.columns);
      if (cells.some((cell) => occupied.has(cell))) continue;
      if (!covered || !cells.some((cell) => covered.has(cell))) return { x, y };
      coveredPosition ??= { x, y };
    }
  }
  return coveredPosition;
}
