import type { TerrainKind, TerrainPiece } from '@app/api/battle-map-terrain';

import { isTechnology, technologyProfiles } from './battlefield-technology';
import type { BattlefieldOptions, BattlefieldPreset } from './battlefields';
import { Rng } from './engine';

export const decorOptions = {
  cactus: 'Cacti',
  rock: 'Rocks',
  bush: 'Bushes',
  palm: 'Palms',
  tree: 'Trees',
  reeds: 'Reeds',
  driftwood: 'Driftwood',
  reef: 'Reefs',
  crystal: 'Crystal clusters',
  crate: 'Crates',
  wreck: 'Wreckage',
  pillar: 'Pillars',
  console: 'Control consoles',
  tank: 'Biotech tanks',
  relic: 'Relics',
  antenna: 'Antennas',
  airlock: 'Airlocks',
  log: 'Fallen logs',
  mushroom: 'Mushrooms',
  thorns: 'Thorn patches',
  stalagmite: 'Stalagmites',
  'ice-spire': 'Ice spires',
  geyser: 'Geysers',
  'lily-pad': 'Lily pads',
  buoy: 'Buoys',
  shipwreck: 'Shipwrecks',
  sandbags: 'Sandbags',
  tent: 'Tents',
  stall: 'Market stalls',
  stairs: 'Stairs',
  campfire: 'Campfires',
  generator: 'Power generators',
  'cryo-pod': 'Cryo pods',
  conduit: 'Energy conduits',
  portal: 'Portals',
} satisfies Partial<Record<TerrainKind, string>>;

export const decorByPreset = {
  oasis: ['cactus', 'rock', 'palm', 'reeds', 'bush', 'lily-pad', 'thorns', 'campfire'],
  coast: ['rock', 'driftwood', 'reeds', 'crate', 'reef', 'buoy', 'shipwreck'],
  river: ['rock', 'reeds', 'driftwood', 'tree', 'bush', 'lily-pad', 'log'],
  ocean: ['reef', 'driftwood', 'wreck', 'buoy', 'shipwreck'],
  dunes: ['cactus', 'rock', 'bush', 'wreck', 'thorns', 'tent', 'campfire'],
  gravel: ['rock', 'bush', 'cactus', 'crate', 'log', 'sandbags', 'campfire'],
  dezolis: ['rock', 'crystal', 'wreck', 'ice-spire', 'geyser'],
  mountains: ['rock', 'crystal', 'tree', 'bush', 'stalagmite', 'mushroom', 'log'],
  city: ['crate', 'tree', 'pillar', 'bush', 'stall', 'stairs', 'sandbags'],
  seed: ['tank', 'console', 'crate', 'airlock', 'wreck', 'generator', 'cryo-pod', 'conduit'],
  wonders: ['relic', 'pillar', 'crystal', 'wreck', 'rock', 'stairs', 'portal'],
  satellite: ['antenna', 'console', 'airlock', 'wreck', 'generator', 'conduit'],
  station: ['console', 'airlock', 'crate', 'tank', 'wreck', 'generator', 'cryo-pod'],
  complex: ['crate', 'console', 'airlock', 'antenna', 'wreck', 'generator', 'conduit', 'stairs'],
  ship: ['console', 'airlock', 'crate', 'wreck', 'cryo-pod', 'conduit'],
} satisfies Record<BattlefieldPreset, (keyof typeof decorOptions)[]>;

export function placeDecor(
  options: BattlefieldOptions,
  tiles: (TerrainKind | undefined)[][],
  occupied: (x: number, y: number) => boolean,
): Omit<TerrainPiece, 'id'>[] {
  const { decor, columns, rows, density, seed, preset, openSpace } = options;
  if (!decor?.length || density === 0) return [];
  const rng = new Rng(seed ^ 0x4a92b8f1);
  const ground = new Set<TerrainKind>(['sand', 'gravel', 'mud', 'snow', 'ice']);
  const floor = isTechnology(preset) ? technologyProfiles[preset].floor : undefined;
  const reserved = new Set<number>();
  const props: Omit<TerrainPiece, 'id'>[] = [];
  const radius = Math.floor((Math.min(columns, rows) * openSpace) / 220);
  const shore = (x: number, y: number) =>
    [tiles[y][x - 1], tiles[y][x + 1], tiles[y - 1]?.[x], tiles[y + 1]?.[x]].includes('shallow');

  function fits(kind: TerrainKind, x: number, y: number) {
    const tile = tiles[y][x];
    if (floor) return tile === floor;
    if (kind === 'lily-pad') return tile === 'shallow';
    if (kind === 'buoy' || kind === 'shipwreck') return tile === 'shallow' || tile === 'deep';
    if (kind === 'ice-spire') return tile === 'snow' || tile === 'ice';
    if (kind === 'reef') return tile === 'shallow' || (preset === 'ocean' && tile === 'deep');
    if (kind === 'reeds') return tile === 'mud' || (tile === 'sand' && shore(x, y));
    if (kind === 'driftwood' && preset === 'ocean') return tile === 'deep' || tile === 'shallow';
    if (kind === 'wreck' && preset === 'ocean') return tile === 'deep';
    if (kind === 'palm' && preset === 'oasis') return tile === 'mud' || (tile === 'sand' && shore(x, y));
    if (kind === 'cactus') return tile === 'sand' || tile === 'gravel';
    return tile !== undefined && ground.has(tile);
  }

  const cells = tiles.flatMap((row, y) =>
    row.flatMap((_, x) =>
      !occupied(x, y) && Math.hypot(x - Math.floor(columns / 2), y - Math.floor(rows / 2)) > radius
        ? [{ x, y, index: y * columns + x }]
        : [],
    ),
  );
  // Give shoreline plants first pick of the few shoreline cells they can use.
  const available = [...new Set(decor)]
    .map((kind) => ({ kind, cells: cells.filter(({ x, y }) => fits(kind, x, y)) }))
    .sort((a, b) => a.cells.length - b.cells.length);
  for (const { kind, cells: candidates } of available) {
    const left = candidates.filter(({ index }) => !reserved.has(index));
    const count = Math.min(
      16,
      Math.max(1, Math.round((candidates.length * density) / (310 * Math.sqrt(decor.length)))),
    );
    for (const { x, y, index } of rng.sample(left, Math.min(left.length, count))) {
      props.push({ kind, x, y, width: 1, height: 1, turn: kind === 'cactus' ? 0 : rng.int(0, 3) });
      reserved.add(index);
    }
  }
  return props;
}
