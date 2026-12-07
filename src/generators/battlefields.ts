import { terrainLimit, type TerrainKind, type TerrainPiece } from '@app/api/battle-map-terrain';
import type { BattleMapGeneration, BattleMapState } from '@app/api/battle-maps.api';

import { placeDecor } from './battlefield-decor';
import { drawTechnology, isTechnology, technologyProfiles } from './battlefield-technology';
import { Rng } from './engine';

export const battlefieldPresets = {
  oasis: { label: 'Motavia Oasis', water: 45 },
  coast: { label: 'Coast & Harbor', water: 50 },
  seed: { label: 'SEED Facility', water: null },
  wonders: { label: 'Era of Wonders Facility', water: null },
  satellite: { label: 'Satellite', water: null },
  station: { label: 'Space Station', water: null },
  complex: { label: 'Orbital Complex', water: null },
  ship: { label: 'Spaceship', water: null },
  river: { label: 'River Crossing', water: 40 },
  ocean: { label: 'Open Sea', water: 85 },
  city: { label: 'City Blocks', water: null },
  dunes: { label: 'Motavia Dunes', water: null },
  gravel: { label: 'Gravel Route', water: null },
  dezolis: { label: 'Dezolis Pass', water: 25 },
  mountains: { label: 'Mountain Pass', water: null },
} satisfies Record<string, { label: string; water: number | null }>;

export type BattlefieldPreset = keyof typeof battlefieldPresets;
export type BattlefieldOptions = Omit<BattleMapGeneration, 'version' | 'preset'> & {
  preset: BattlefieldPreset;
  version?: 1 | 2;
};

export function battlefieldDefaults(preset: BattlefieldPreset) {
  const features = {
    dens: preset === 'dunes' || preset === 'mountains' ? 2 : 0,
    wells: preset === 'oasis' || preset === 'city' ? 1 : 0,
    cliffs: preset === 'mountains' ? 4 : preset === 'dezolis' ? 2 : 0,
    ruins: preset === 'gravel' ? 2 : 0,
    houseDensity: preset === 'city' ? 60 : preset === 'coast' ? 20 : 0,
  };
  return {
    preset,
    features,
    landform: 'varied' as const,
    condition: isTechnology(preset) ? technologyProfiles[preset].condition : undefined,
    water: battlefieldPresets[preset].water ?? 0,
    version: 2 as const,
  };
}

function mergeTiles(tiles: (TerrainKind | undefined)[][]) {
  const pieces: Omit<TerrainPiece, 'id'>[] = [];
  let previous = new Map<string, Omit<TerrainPiece, 'id'>>();
  tiles.forEach((row, y) => {
    const current = new Map<string, Omit<TerrainPiece, 'id'>>();
    for (let x = 0; x < row.length; ) {
      const kind = row[x];
      let end = x + 1;
      while (end < row.length && row[end] === kind) end++;
      if (kind) {
        const width = end - x;
        const key = `${kind}-${x}-${width}`;
        const existing = previous.get(key);
        const piece = existing ?? { kind, x, y, width, height: 0, turn: 0 };
        piece.height += 1;
        if (!existing) pieces.push(piece);
        current.set(key, piece);
      }
      x = end;
    }
    previous = current;
  });
  return pieces;
}

export function generateBattlefield(options: BattlefieldOptions): BattleMapState {
  const { preset, columns, rows, seed, density, routeWidth, water, openSpace } = options;
  const version = options.version ?? 2;
  const customDecor = version === 2 && options.decor !== undefined;
  const rng = new Rng(seed);
  const midX = Math.floor(columns / 2);
  const midY = Math.floor(rows / 2);
  const tiles: (TerrainKind | undefined)[][] = Array.from({ length: rows }, () => Array(columns).fill(undefined));
  const objects: Omit<TerrainPiece, 'id'>[] = [];
  function place(kind: TerrainKind, x: number, y: number, width = 1, height = 1, turn = 0) {
    if (x >= 0 && y >= 0 && x + width <= columns && y + height <= rows) {
      objects.push({ kind, x, y, width, height, turn });
    }
  }
  function paint(kind: TerrainKind, x: number, y: number, width: number, height: number) {
    for (let j = Math.max(0, y); j < Math.min(rows, y + height); j++) {
      for (let i = Math.max(0, x); i < Math.min(columns, x + width); i++) tiles[j][i] = kind;
    }
  }
  function scatter(kinds: readonly TerrainKind[], fits: (x: number, y: number) => boolean) {
    if (customDecor) return;
    const cells = Array.from({ length: rows * columns }, (_, i) => i).filter((i) =>
      fits(i % columns, Math.floor(i / columns)),
    );
    const count = Math.round((cells.length * density) / 550);
    for (const i of rng.sample(cells, count)) {
      place(rng.pick(kinds), i % columns, Math.floor(i / columns), 1, 1, rng.int(0, 3));
    }
  }
  const openRadius = Math.floor((Math.min(columns, rows) * openSpace) / 220);
  const inClearing = (x: number, y: number) => Math.hypot(x - midX, y - midY) <= openRadius;
  const phase = rng.next() * Math.PI * 2;
  const relief = options.landform === 'open' ? 0.45 : options.landform === 'rugged' ? 1.7 : 1;
  const bend = (i: number) => {
    const curve = Math.sin(i * 0.26 + phase) * Math.min(2.5, columns / 9);
    if (version === 1) return curve;
    return (curve + Math.sin(i * 0.44 + phase * 1.7) * 0.7) * relief;
  };
  const presetsWithRooms = { seed: 3, wonders: 3, satellite: 2, station: 3, complex: 4, ship: 2 };
  if (version === 2 && isTechnology(preset)) {
    drawTechnology({ ...options, preset }, tiles, rng, paint, place);
  } else if (preset in presetsWithRooms) {
    const bands = Math.min(Math.floor((columns - 1) / 3), presetsWithRooms[preset as keyof typeof presetsWithRooms]);
    const corridor = Math.min(routeWidth, Math.max(1, rows - 6));
    const top = Math.floor((rows - corridor) / 2);
    const bottom = top + corridor;
    const floor = preset === 'wonders' ? 'ancient' : 'floor';
    paint(floor, 1, top, columns - 2, corridor);
    for (let i = 0; i < bands; i++) {
      const x = 1 + Math.floor((i * (columns - 2)) / bands);
      const width = Math.floor(((i + 1) * (columns - 2)) / bands) - x;
      const roomTop = rng.int(1, Math.max(1, Math.floor(top / 2)));
      const roomBottom = rows - rng.int(1, Math.max(1, Math.floor((rows - bottom) / 2)));
      paint(floor, x, roomTop, width, top - roomTop);
      paint(floor, x, bottom, width, roomBottom - bottom);
    }
    const floors = tiles.map((row) => [...row]);
    tiles.forEach((row, y) =>
      row.forEach((kind, x) => {
        if (!kind && (floors[y - 1]?.[x] || floors[y + 1]?.[x] || floors[y][x - 1] || floors[y][x + 1])) {
          row[x] = 'wall';
        }
      }),
    );
    scatter(
      preset === 'wonders' ? ['wreck', 'rock'] : ['crate', 'wreck'],
      (x, y) => tiles[y][x] === floor && (y < top || y >= bottom) && !inClearing(x, y),
    );
  } else if (preset === 'oasis') {
    const cx = midX + rng.int(-1, 1);
    const cy = midY + rng.int(-1, 1);
    const rx = columns * (0.13 + water * 0.0025);
    const ry = rows * (0.12 + water * 0.0024);
    tiles.forEach((row, y) =>
      row.forEach((_, x) => {
        const edge = version === 1 ? 0.11 : 0.17 * relief;
        const distance = Math.hypot((x - cx) / rx, (y - cy) / ry) + Math.sin(x * 0.9 + y * 0.7 + phase) * edge;
        row[x] = distance < 0.68 ? 'deep' : distance < 1 ? 'shallow' : distance < 1.21 ? 'mud' : 'sand';
        if (!customDecor && distance >= 1 && distance < 1.4 && !inClearing(x, y) && rng.chance(density / 480)) {
          place('palm', x, y);
        }
      }),
    );
    scatter(['rock', 'bush'], (x, y) => tiles[y][x] === 'sand' && !inClearing(x, y));
  } else if (preset === 'coast' || preset === 'ocean' || preset === 'river') {
    const shore = (y: number) => Math.max(2, Math.min(columns - 3, (columns * water) / 100 + bend(y)));
    const riverX = (y: number) => midX + bend(y);
    const halfRiver = Math.max(1.2, columns * (0.07 + water * 0.002));
    tiles.forEach((row, y) =>
      row.forEach((_, x) => {
        if (preset === 'ocean') row[x] = Math.sin(x * 0.51 + y * 0.31 + phase) > 1 - water / 150 ? 'shallow' : 'deep';
        else if (preset === 'coast') row[x] = x < shore(y) - 2 ? 'deep' : x < shore(y) ? 'shallow' : 'sand';
        else {
          const distance = Math.abs(x - riverX(y));
          row[x] =
            distance < halfRiver - 1
              ? 'deep'
              : distance < halfRiver
                ? 'shallow'
                : distance < halfRiver + 1
                  ? 'mud'
                  : 'sand';
          if (Math.abs(y - midY) < routeWidth / 2 && distance >= halfRiver) row[x] = 'trail';
        }
      }),
    );
    if (preset === 'coast') {
      const edge = Math.floor(shore(midY));
      place('dock', Math.max(0, edge - 5), midY, Math.min(5, edge) + 1, Math.min(2, routeWidth));
      place('boat', Math.max(0, edge - 5), midY - 2, Math.min(4, edge), 2);
    } else if (preset === 'ocean') {
      place('boat', midX - 3, midY - 1, 6, 3);
    } else {
      const start = Math.max(0, Math.floor(riverX(midY) - halfRiver));
      const end = Math.min(columns, Math.ceil(riverX(midY) + halfRiver) + 1);
      place('bridge', start, midY, end - start, Math.min(2, routeWidth));
    }
    scatter(['rock', 'bush'], (x, y) => tiles[y][x] === 'sand' && !inClearing(x, y));
  } else {
    const base = preset === 'dezolis' ? 'snow' : preset === 'dunes' ? 'sand' : 'gravel';
    const centerX = midX + (version === 2 ? Math.round(Math.cos(phase) * Math.floor(columns / 5)) : 0);
    const centerY = midY + (version === 2 ? Math.round(Math.sin(phase) * Math.floor(rows / 6)) : 0);
    tiles.forEach((row, y) =>
      row.forEach((_, x) => {
        const route =
          preset === 'city'
            ? Math.abs(x - centerX) < routeWidth / 2 || Math.abs(y - centerY) < routeWidth / 2
            : Math.abs(y - centerY - bend(x)) < routeWidth / 2;
        row[x] = route ? 'trail' : base;
        if (!route && preset === 'dezolis' && Math.sin(x * 0.37 + y * 0.26 + phase) > 1 - water / 90) row[x] = 'ice';
        if (!route && version === 2 && preset !== 'city' && row[x] === base) {
          const altitude = Math.sin(x * 0.23 + phase) * Math.cos(y * 0.31 - phase);
          if (altitude > 0.82 / relief) row[x] = base === 'sand' ? 'gravel' : base === 'snow' ? 'ice' : 'sand';
        }
      }),
    );
    if (preset === 'city' && version === 1) {
      const setback = Math.ceil(routeWidth / 2);
      for (const x of [1, midX + setback])
        for (const y of [1, midY + setback]) {
          const w = Math.min(midX - setback - 1, columns - x - 1);
          const h = Math.min(midY - setback - 1, rows - y - 1);
          if (w >= 2 && h >= 2) place('wall', x, y, w, h);
        }
    }
    scatter(
      version === 1 && (preset === 'mountains' || preset === 'dezolis') ? ['rock', 'cliff'] : ['rock', 'bush'],
      (x, y) => preset !== 'city' && tiles[y][x] !== 'trail' && !inClearing(x, y),
    );
  }

  const surface = mergeTiles(tiles);
  const extras: Omit<TerrainPiece, 'id'>[] = [];
  if (version === 2 && !isTechnology(preset) && preset !== 'ocean') {
    const features = options.features ?? battlefieldDefaults(preset).features;
    const additions = new Rng(seed ^ 0x6bd3fc64);
    const occupied = new Set<number>();
    const land = new Set<TerrainKind>(['sand', 'gravel', 'mud', 'snow', 'ice']);
    function footprint(x: number, y: number, width: number, height: number) {
      const cells: number[] = [];
      for (let j = y; j < y + height; j++) {
        for (let i = x; i < x + width; i++) cells.push(j * columns + i);
      }
      return cells;
    }
    objects.forEach(({ x, y, width, height }) => {
      footprint(x, y, width, height).forEach((i) => occupied.add(i));
    });
    const candidates = additions.sample(
      Array.from({ length: columns * rows }, (_, i) => i),
      columns * rows,
    );
    function add(kind: TerrainKind, target: number, width: number, height: number, step = 1, turn = 0) {
      if (!target) return;
      let count = 0;
      for (const i of candidates) {
        const x = i % columns;
        const y = Math.floor(i / columns);
        if (x % step || y % step || x + width > columns || y + height > rows) continue;
        const cells = footprint(x, y, width, height);
        if (
          cells.some((cell) => {
            const a = cell % columns;
            const b = Math.floor(cell / columns);
            const tile = tiles[b][a];
            return occupied.has(cell) || inClearing(a, b) || !tile || !land.has(tile);
          })
        )
          continue;
        extras.push({ kind, x, y, width, height, turn });
        cells.forEach((cell) => occupied.add(cell));
        if (++count === target) break;
      }
    }
    add('well', features.wells, 1, 1);
    add('den', features.dens, 1, 1);
    add('ruin', features.ruins, 2, 2);
    const vertical = additions.chance(0.5);
    add('cliff', features.cliffs, vertical ? 1 : 3, vertical ? 3 : 1, 1, vertical ? 1 : 0);
    const lots = Math.max(1, Math.round((columns * rows) / (preset === 'city' ? 13 : 24)));
    add('house', Math.round((lots * features.houseDensity) / 100), 2, 2, 3);
    if (preset === 'city' && !customDecor) add('crate', Math.round((lots * density) / 230), 1, 1);
  }

  if (customDecor) {
    const footprints = new Set<number>();
    for (const piece of [...objects, ...extras]) {
      for (let y = piece.y; y < piece.y + piece.height; y++) {
        for (let x = piece.x; x < piece.x + piece.width; x++) footprints.add(y * columns + x);
      }
    }
    objects.push(...placeDecor(options, tiles, (x, y) => footprints.has(y * columns + x)));
  }
  const generation = version === 1 ? { ...options, version } : { ...battlefieldDefaults(preset), ...options, version };
  // Prefer map geometry and requested features if ambient obstacles would exceed the save limit.
  const ambient =
    version === 1 ? objects : objects.slice(0, Math.max(0, terrainLimit - surface.length - extras.length));
  const pieces = [...surface, ...ambient, ...extras].map((piece, index) => ({
    ...piece,
    id: `gen-${index}`,
  }));
  return { columns, rows, strokes: [], tokens: [], terrain: pieces, generation };
}
