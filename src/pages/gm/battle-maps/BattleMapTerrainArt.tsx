import type { ReactNode } from 'react';

import { terrainArt, type TerrainKind } from '@app/api/battle-map-terrain';

// theme-isolation-ignore-file These colors show the artwork used on the grid.
export function BattleMapTerrainArt({ kind }: { kind: TerrainKind }) {
  const [fill, stroke, path, silhouette] = terrainArt[kind];
  return (
    <>
      {!silhouette && <rect width={1} height={1} fill={fill} />}
      <path d={path} fill={silhouette ? fill : 'none'} stroke={stroke} strokeWidth=".045" strokeLinejoin="round" />
    </>
  );
}

export function TerrainLabel({ kind, children }: { kind: TerrainKind; children: ReactNode }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, verticalAlign: 'middle' }}>
      <svg
        aria-hidden="true"
        focusable="false"
        width="22"
        height="22"
        viewBox="-.1 -.1 1.2 1.2"
        style={{ flexShrink: 0 }}
      >
        <rect x="-.1" y="-.1" width="1.2" height="1.2" rx=".14" fill="#172233" />
        <BattleMapTerrainArt kind={kind} />
      </svg>
      {children}
    </span>
  );
}
