import type { TerrainKind } from '@app/api/battle-map-terrain';
import type { BattleMapGeneration } from '@app/api/battle-maps.api';

import type { BattlefieldOptions } from './battlefields';
import type { Rng } from './engine';

type Condition = NonNullable<BattleMapGeneration['condition']>;
export const technologyProfiles = {
  seed: { floor: 'lab', feature: 'tank', condition: 'intact' },
  wonders: { floor: 'vault', feature: 'relic', condition: 'ruined' },
  satellite: { floor: 'satellite', feature: 'antenna', condition: 'worn' },
  station: { floor: 'promenade', feature: 'airlock', condition: 'intact' },
  complex: { floor: 'freight', feature: 'crate', condition: 'worn' },
  ship: { floor: 'hull', feature: 'airlock', condition: 'intact' },
} satisfies Record<string, { floor: TerrainKind; feature: TerrainKind; condition: Condition }>;

type TechnologyPreset = keyof typeof technologyProfiles;
export function isTechnology(preset: string): preset is TechnologyPreset {
  return Object.hasOwn(technologyProfiles, preset);
}

export type PaintTerrain = (kind: TerrainKind, x: number, y: number, width: number, height: number) => void;

export function drawTechnology(
  options: BattlefieldOptions & { preset: TechnologyPreset },
  tiles: (TerrainKind | undefined)[][],
  rng: Rng,
  paint: PaintTerrain,
  place: (kind: TerrainKind, x: number, y: number, width?: number, height?: number, turn?: number) => void,
) {
  const { preset, columns: w, rows: h, routeWidth, density, openSpace } = options;
  const { floor, feature, condition: defaultCondition } = technologyProfiles[preset];
  const condition = options.condition ?? defaultCondition;
  const cx = Math.floor(w / 2);
  const cy = Math.floor(h / 2);
  const central = Math.floor((Math.min(w, h) * openSpace) / 190);
  const vein = Math.min(routeWidth, Math.max(1, Math.floor(Math.min(w, h) / 4)));
  const west = cx - Math.floor(vein / 2);
  const north = cy - Math.floor(vein / 2);
  const layout = (x: number, y: number, width: number, height: number, kind: TerrainKind = floor) =>
    paint(kind, x, y, width, height);
  const chamber = (x: number, y: number, rx: number, ry: number, diamond = false) => {
    for (let j = -ry; j <= ry; j++) {
      for (let i = -rx; i <= rx; i++) {
        const dx = Math.abs(i) / rx;
        const dy = Math.abs(j) / ry;
        if ((diamond ? dx + dy : Math.hypot(dx, dy)) <= 1) layout(x + i, y + j, 1, 1);
      }
    }
  };
  const jitter = () => rng.int(-1, 1);

  switch (preset) {
    case 'seed': {
      // A straight decontamination hall feeds separate labs.
      layout(1, north, w - 2, vein, 'floor');
      const count = Math.max(2, Math.floor(w / 6));
      for (let i = 0; i < count; i++) {
        const x = 1 + Math.floor((i * (w - 2)) / count);
        const width = Math.max(2, Math.floor((w - 2) / count) - 1);
        const inset = rng.int(1, Math.max(1, Math.floor(h / 4)));
        layout(x, inset, width, north - inset);
        layout(x, north + vein, width, Math.max(1, h - (north + vein) - inset));
      }
      break;
    }
    case 'wonders': {
      // A buried vault opens into a diamond-shaped chamber and uneven annexes.
      chamber(cx, cy, cx - 1, cy - 1, true);
      layout(west, 1, vein, h - 2);
      layout(1, north, w - 2, vein);
      const annex = Math.max(1, Math.floor(Math.min(w, h) / 5));
      chamber(Math.max(1, Math.floor(w / 4) + jitter()), cy + 1, annex, annex, true);
      chamber(Math.min(w - 2, Math.floor(w * 0.76) + jitter()), cy - 1, annex, annex, true);
      break;
    }
    case 'satellite': {
      const body = Math.min(w - 4, Math.max(3, Math.floor(w / 3) + jitter()));
      const height = Math.max(3, Math.floor(h * 0.44));
      const left = cx - Math.floor(body / 2);
      layout(1, north, w - 2, vein, 'hull');
      layout(left, cy - Math.floor(height / 2), body, height);
      const panel = Math.max(1, Math.floor(w / 5));
      layout(1, Math.max(1, cy - 2), panel, Math.min(4, h - 2));
      layout(w - panel - 1, Math.max(1, cy - 2), panel, Math.min(4, h - 2));
      break;
    }
    case 'station': {
      chamber(cx, cy, Math.max(2, Math.floor(w / 4)), Math.max(2, Math.floor(h / 4)));
      layout(west, 1, vein, h - 2, 'floor');
      layout(1, north, w - 2, vein, 'floor');
      const podW = Math.max(2, Math.floor(w / 4));
      const podH = Math.max(2, Math.floor(h / 4) + jitter());
      layout(cx - Math.floor(podW / 2), 1, podW, podH);
      layout(cx - Math.floor(podW / 2), h - podH - 1, podW, podH);
      layout(1, cy - Math.floor(podH / 2), podW, podH);
      layout(w - podW - 1, cy - Math.floor(podH / 2), podW, podH);
      break;
    }
    case 'complex': {
      // Twin hangars connect through a loading spine with outward docks.
      const top = rng.int(1, Math.max(1, Math.floor(h / 5)));
      const wing = Math.max(2, Math.floor(w * 0.29));
      layout(1, top, wing, h - top - 2);
      layout(w - wing - 1, 2, wing, h - 3);
      for (const y of [Math.max(1, Math.floor(h / 4)), north, Math.floor(h * 0.7)]) {
        layout(1, y, w - 2, vein, 'floor');
      }
      layout(west, 1, vein, h - 2);
      break;
    }
    case 'ship': {
      // A tapered bow widens into a hull, then splits at the aft engines.
      const bow = Math.max(2, Math.floor(h / 3) + jitter());
      for (let y = 1; y < h - 1; y++) {
        const half = Math.max(1, Math.floor(Math.min(1, y / bow) * (cx - 1)));
        if (y >= h - Math.max(2, Math.floor(h / 5))) {
          layout(cx - half, y, half, 1, 'freight');
          layout(cx + 1, y, Math.max(1, half - 1), 1, 'freight');
        } else {
          layout(cx - half, y, Math.min(w - 1 - cx + half, half * 2 + 1), 1);
          layout(west, y, vein, 1, 'floor');
        }
      }
      break;
    }
  }

  const floors = tiles.map((row) => [...row]);
  const spots: [number, number][] = [];
  const deck = ([x, y]: [number, number]) => floors[y]?.[x];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const neighbors: [number, number][] = [
        [x + 1, y],
        [x - 1, y],
        [x, y + 1],
        [x, y - 1],
      ];
      if (!floors[y][x] && neighbors.some(deck)) {
        if (condition !== 'ruined' || !rng.chance(0.26)) tiles[y][x] = 'wall';
        else if (rng.chance(0.55)) place('ruin', x, y);
      } else if (floors[y][x] === floor && Math.hypot(x - cx, y - cy) > central) {
        spots.push([x, y]);
      }
    }
  }
  if (options.decor !== undefined) return;
  const landmarks = Math.min(spots.length, Math.max(1, Math.floor((spots.length * density) / 650)));
  rng.sample(spots, landmarks).forEach(([x, y], index) => {
    const kind = index === 0 || condition === 'intact' ? feature : rng.pick<TerrainKind>([feature, 'wreck', 'ruin']);
    place(kind, x, y, 1, 1, rng.int(0, 3));
  });
}
