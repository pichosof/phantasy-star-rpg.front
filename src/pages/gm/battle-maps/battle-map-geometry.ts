import type { BattleMapState, MapPoint, MapToken } from '@app/api/battle-maps.api';

export const tokenKey = (token: MapToken) => token.id ?? `player-${token.playerId}`;
export const clamp = (value: number, max: number) => Math.max(0, Math.min(max, value));

export function cellAt([x, y]: MapPoint, state: BattleMapState, size = 1) {
  return { x: Math.floor(clamp(x, state.columns - size)), y: Math.floor(clamp(y, state.rows - size)) };
}

export function cellsBetween(from: MapPoint, to: MapPoint, state: BattleMapState) {
  const a = cellAt(from, state);
  const b = cellAt(to, state);
  const cells: number[] = [];
  for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y); y += 1)
    for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x += 1) cells.push(y * state.columns + x);
  return cells;
}

export function footprint(label?: string | null) {
  const size = label?.trim().toLowerCase();
  if (size === 'large' || size === 'grande') return 2;
  if (size === 'huge' || size === 'enorme') return 3;
  if (size === 'gargantuan' || size === 'imenso' || size === 'gargantuesco') return 4;
  if (size === 'colossal') return 6;
  return 1;
}

export async function mapJpeg(file: File) {
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Could not prepare the image.');
    for (const maxSize of [1280, 960, 720]) {
      const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.85, 0.7, 0.55]) {
        const jpeg = canvas.toDataURL('image/jpeg', quality).split(',')[1];
        if (jpeg && jpeg.length <= 227000) return jpeg;
      }
    }
    throw new Error('The background could not be resized to fit the map.');
  } finally {
    bitmap.close();
  }
}
