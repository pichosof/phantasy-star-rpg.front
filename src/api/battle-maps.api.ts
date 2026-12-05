import { http } from './http.api';

export type MapPoint = [number, number];
export interface MapStroke {
  color: string;
  points: MapPoint[];
}
export interface MapToken {
  playerId: number;
  name: string;
  color: string;
  x: number;
  y: number;
}
export interface BattleMapState {
  columns: number;
  rows: number;
  strokes: MapStroke[];
  tokens: MapToken[];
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
  async create(name: string, columns: number, rows: number): Promise<BattleMap> {
    return (await http.post(path, { name, columns, rows })).data;
  },
  async get(id: number): Promise<BattleMap> {
    return (await http.get(`${path}/${id}`)).data;
  },
  async save(map: BattleMap, state: BattleMapState): Promise<BattleMap> {
    return (await http.put(`${path}/${map.id}`, { version: map.version, state })).data;
  },
  async send(map: BattleMap): Promise<BattleMap> {
    return (await http.post(`${path}/${map.id}/publish`, { version: map.version })).data;
  },
};
