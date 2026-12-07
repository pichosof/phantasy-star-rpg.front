import { http } from './http.api';
import type { TerrainKind, TerrainPiece } from './battle-map-terrain';

export type MapPoint = [number, number];
export interface MapStroke {
  color: string;
  points: MapPoint[];
}
export interface MapToken {
  playerId?: number;
  monsterId?: number;
  id?: string;
  name: string;
  color: string;
  x: number;
  y: number;
  size?: number;
  hidden?: boolean;
  combatantId?: string;
}
export type MapShapeKind = 'wall' | 'door' | 'area' | 'line' | 'burst' | 'cone';
export type MapMark =
  | { kind: 'label'; color: string; at: MapPoint; text: string }
  | { kind: MapShapeKind; color: string; from: MapPoint; to: MapPoint };
export interface MapBackground {
  jpeg: string;
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface BattleMapGeneration {
  version: number;
  preset: string;
  seed: number;
  density: number;
  routeWidth: number;
  openSpace: number;
  water: number;
  features?: {
    dens: number;
    wells: number;
    cliffs: number;
    ruins: number;
    houseDensity: number;
  };
  landform?: 'varied' | 'open' | 'rugged';
  decor?: TerrainKind[];
  condition?: 'intact' | 'worn' | 'ruined';
  columns: number;
  rows: number;
}
export interface BattleMapState {
  columns: number;
  rows: number;
  strokes: MapStroke[];
  tokens: MapToken[];
  fog?: number[];
  marks?: MapMark[];
  encounterId?: number;
  shareKey?: string;
  background?: MapBackground;
  terrain?: TerrainPiece[];
  generation?: BattleMapGeneration;
}
export interface BattleMap {
  id: number;
  name: string;
  state: BattleMapState;
  version: number;
  channelId: string | null;
  messageId: string | null;
  publishedVersion: number | null;
}

const path = '/api/gm/battle-maps';
export const BattleMapsApi = {
  async list(): Promise<Omit<BattleMap, 'state'>[]> {
    return (await http.get(path)).data;
  },
  async create(
    name: string,
    columns: number,
    rows: number,
    layout?: Pick<BattleMapState, 'terrain' | 'generation'>,
  ): Promise<BattleMap> {
    return (await http.post(path, { name, columns, rows, ...layout })).data;
  },
  async get(id: number): Promise<BattleMap> {
    return (await http.get(`${path}/${id}`)).data;
  },
  async createFromDraft(name: string, state: BattleMapState): Promise<BattleMap> {
    return (await http.post(path, { name, state })).data;
  },
  async save(map: BattleMap, state: BattleMapState): Promise<BattleMap> {
    return (await http.put(`${path}/${map.id}`, { version: map.version, state })).data;
  },
  async send(map: BattleMap): Promise<BattleMap> {
    return (await http.post(`${path}/${map.id}/publish`, { version: map.version })).data;
  },
  async preview(id: number, state: BattleMapState): Promise<Blob> {
    return (await http.post<Blob>(`${path}/${id}/preview`, state, { responseType: 'blob' })).data;
  },
  async shared(key: string, after: string | undefined, signal: AbortSignal) {
    const response = await http.get<Blob>(`/api/battle-maps/shared/${encodeURIComponent(key)}`, {
      params: { after },
      responseType: 'blob',
      signal,
    });
    return {
      image: response.status === 200 ? response.data : undefined,
      revision: typeof response.headers['x-map-revision'] === 'string' ? response.headers['x-map-revision'] : undefined,
    };
  },
};
