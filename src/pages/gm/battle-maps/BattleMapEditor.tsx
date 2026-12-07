import { Alert, Button, Input, InputNumber, Modal, Select, Spin, Switch, Typography } from 'antd';
import { useEffect, useRef, useState, type PointerEvent } from 'react';

import { terrainLimit, type TerrainKind, type TerrainPiece } from '@app/api/battle-map-terrain';
import {
  BattleMapsApi,
  type BattleMap,
  type BattleMapState,
  type MapBackground,
  type MapPoint,
  type MapShapeKind,
  type MapStroke,
  type MapToken,
} from '@app/api/battle-maps.api';
import { getEncounter, type Encounter } from '@app/api/encounters.api';
import { apiErrorMessage } from '@app/utils/api-error';
import { ROUTES } from '@app/constants/routes';

import { BattleMapDrawing } from './BattleMapDrawing';
import { TerrainLabel } from './BattleMapTerrainArt';
import * as S from './BattleMaps.styles';
import { cellAt, cellsBetween, clamp, mapJpeg, tokenKey } from './battle-map-geometry';
import { useBattleMapDraft } from './useBattleMapDraft';
import { importCombatants } from './import-combatants';

// theme-isolation-ignore-file These fixed colors belong to the drawing and its exported tokens.
const playerColors = ['#37558c', '#85502e', '#4d6b45', '#795080', '#973e50', '#306d72'];
const genericChoice = { value: 'generic', label: 'Generic token' };
const tools = [
  ['token', 'Move / place tokens'],
  ['draw', 'Freehand'],
  ['erase', 'Erase'],
  ['wall', 'Wall'],
  ['door', 'Door'],
  ['area', 'Terrain area'],
  ['label', 'Label'],
  ['cover', 'Cover squares'],
  ['reveal', 'Reveal squares'],
  ['ruler', 'Ruler'],
  ['pan', 'Pan'],
  ['line', 'Line template'],
  ['burst', 'Burst template'],
  ['cone', 'Cone template'],
] as const;
type Tool = (typeof tools)[number][0] | 'terrain';
const terrainNames: Record<TerrainKind, string> = {
  log: 'Fallen log',
  mushroom: 'Mushrooms',
  thorns: 'Thorn patch',
  stalagmite: 'Stalagmites',
  'ice-spire': 'Ice spires',
  geyser: 'Geyser',
  'lily-pad': 'Lily pads',
  buoy: 'Buoy',
  shipwreck: 'Shipwreck',
  sandbags: 'Sandbags',
  tent: 'Tent',
  stall: 'Market stall',
  stairs: 'Stairs',
  campfire: 'Campfire',
  generator: 'Power generator',
  'cryo-pod': 'Cryo pod',
  conduit: 'Energy conduit',
  portal: 'Portal',
  cactus: 'Cactus',
  reeds: 'Reeds',
  driftwood: 'Driftwood',
  reef: 'Reef',
  crystal: 'Crystal cluster',
  pillar: 'Pillar',
  console: 'Control console',
  den: 'Burrow',
  well: 'Well',
  house: 'House',
  ruin: 'Ruins',
  lab: 'Laboratory floor',
  vault: 'Vault floor',
  satellite: 'Service floor',
  promenade: 'Promenade floor',
  freight: 'Freight floor',
  hull: 'Ship deck',
  tank: 'Biotech tank',
  relic: 'Relic',
  antenna: 'Antenna',
  airlock: 'Airlock',
  sand: 'Sand',
  trail: 'Trail',
  gravel: 'Gravel',
  snow: 'Snow',
  ice: 'Ice',
  mud: 'Mud',
  shallow: 'Shallow water',
  deep: 'Deep water',
  floor: 'Metal floor',
  ancient: 'Ancient floor',
  wall: 'Structure',
  cliff: 'Cliff',
  bridge: 'Bridge',
  dock: 'Dock',
  bush: 'Bush',
  rock: 'Rock',
  tree: 'Tree',
  palm: 'Palm tree',
  crate: 'Crate',
  wreck: 'Wreckage',
  boat: 'Boat',
};
const terrainCategories: Record<string, TerrainKind[]> = {
  'Nature & geology': [
    'bush',
    'cactus',
    'tree',
    'palm',
    'mushroom',
    'log',
    'thorns',
    'rock',
    'cliff',
    'crystal',
    'stalagmite',
    'ice-spire',
    'geyser',
    'den',
  ],
  'Water & coast': ['shallow', 'deep', 'reeds', 'lily-pad', 'driftwood', 'reef', 'buoy', 'dock', 'boat', 'shipwreck'],
  'Buildings & camps': [
    'house',
    'ruin',
    'wall',
    'pillar',
    'well',
    'bridge',
    'stairs',
    'stall',
    'tent',
    'campfire',
    'sandbags',
    'crate',
  ],
  'Technology & relics': [
    'console',
    'generator',
    'conduit',
    'cryo-pod',
    'tank',
    'antenna',
    'airlock',
    'portal',
    'relic',
    'wreck',
  ],
  'Ground & floors': [
    'sand',
    'gravel',
    'mud',
    'trail',
    'snow',
    'ice',
    'floor',
    'ancient',
    'lab',
    'vault',
    'satellite',
    'promenade',
    'freight',
    'hull',
  ],
};
type TerrainPaletteItem = { label: string; value: TerrainKind };
type TerrainPaletteGroup = { label: string; options: TerrainPaletteItem[]; value?: never };
const terrainPalette: TerrainPaletteGroup[] = Object.entries(terrainCategories).map(([label, kinds]) => ({
  label,
  options: kinds.map((value) => ({ label: terrainNames[value], value })),
}));
type RangeTool = MapShapeKind | 'cover' | 'reveal' | 'ruler';
const isShapeTool = (tool: RangeTool): tool is MapShapeKind =>
  tool !== 'cover' && tool !== 'reveal' && tool !== 'ruler';
type Gesture =
  | { kind: 'draw'; pointerId: number; stroke: MapStroke }
  | { kind: 'token'; pointerId: number; token: MapToken; offset: MapPoint }
  | { kind: 'terrain'; pointerId: number; piece: TerrainPiece; origin: MapPoint; placing: boolean }
  | { kind: 'range'; pointerId: number; tool: RangeTool; from: MapPoint; to: MapPoint; color: string }
  | { kind: 'pan'; pointerId: number; origin: MapPoint; client: MapPoint; scale: number };
export interface TokenChoice {
  value: string;
  label: string;
  name: string;
  playerId?: number;
  monsterId?: number;
  size: number;
}

function uniqueName(name: string, tokens: MapToken[]) {
  const base = name.replace(/ #\d+$/, '').slice(0, 73);
  const used = new Set(tokens.map((item) => item.name));
  if (!used.has(base)) return base;
  let number = 2;
  while (used.has(`${base} #${number}`)) number += 1;
  return `${base} #${number}`;
}

function fogOf(state: BattleMapState, from: MapPoint, to: MapPoint, cover: boolean) {
  const fog = new Set(state.fog ?? []);
  for (const cell of cellsBetween(from, to, state)) {
    if (cover) fog.add(cell);
    else fog.delete(cell);
  }
  return [...fog].sort((a, b) => a - b);
}

export function BattleMapEditor({
  initial,
  choices,
  encounters,
  refreshEncounters,
}: {
  initial: BattleMap;
  choices: TokenChoice[];
  encounters: { id: number; name: string }[];
  refreshEncounters: () => void;
}) {
  const saved = useBattleMapDraft(initial);
  return (
    <BattleMapDraftEditor
      draft={saved.draft}
      update={saved.update}
      choices={choices}
      saved={saved}
      encounters={encounters}
      refreshEncounters={refreshEncounters}
    />
  );
}

export function BattleMapDraftEditor({
  draft,
  update,
  choices,
  saved,
  encounters = [],
  refreshEncounters,
  readOnly = false,
}: {
  draft: BattleMapState;
  update: (state: BattleMapState) => void;
  choices: TokenChoice[];
  saved?: ReturnType<typeof useBattleMapDraft>;
  encounters?: { id: number; name: string }[];
  refreshEncounters?: () => void;
  readOnly?: boolean;
}) {
  const [draftError, setDraftError] = useState('');
  const map = saved?.map;
  const error = saved?.error ?? draftError;
  const setError = saved?.setError ?? setDraftError;
  const mapId = map?.id;
  const [tool, setTool] = useState<Tool>('draw');
  const [color, setColor] = useState('#e4bb77');
  const [label, setLabel] = useState('');
  const [choiceId, setChoiceId] = useState<string>();
  const [duplicate, setDuplicate] = useState<MapToken>();
  const [selected, setSelected] = useState<string>();
  const [terrainTool, setTerrainTool] = useState<TerrainKind | 'select' | 'erase'>('select');
  const [terrainId, setTerrainId] = useState<string>();
  const [gestureView, setGestureView] = useState<Gesture | null>(null);
  const [undo, setUndo] = useState<BattleMapState[]>([]);
  const [view, setView] = useState({ x: 0, y: 0, zoom: 1 });
  const [encounter, setEncounter] = useState<Encounter>();
  const [encounterError, setEncounterError] = useState('');
  const [importResult, setImportResult] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewError, setPreviewError] = useState('');
  const [backgroundOpen, setBackgroundOpen] = useState(false);
  const [loadingBackground, setLoadingBackground] = useState(false);
  const gesture = useRef<Gesture | null>(null);
  const token = draft.tokens.find((item) => tokenKey(item) === selected);
  const pointCount = draft.strokes.reduce((total, stroke) => total + stroke.points.length, 0);
  const marks = draft.marks ?? [];
  const terrain = draft.terrain ?? [];
  const selectedPiece = terrain.find(({ id }) => id === terrainId);
  const placingKind =
    tool === 'terrain' && terrainTool !== 'select' && terrainTool !== 'erase' ? terrainTool : undefined;
  const disabled = readOnly || saved?.sending || saved?.conflict;

  useEffect(() => {
    if (!draft.encounterId) return;
    const id = draft.encounterId;
    let alive = true;
    let timer: number;
    async function read() {
      try {
        const result = await getEncounter(id);
        if (alive) {
          setEncounter(result);
          setEncounterError('');
        }
      } catch (e) {
        if (alive) {
          setEncounter(undefined);
          setEncounterError(apiErrorMessage(e));
        }
      } finally {
        if (alive) timer = window.setTimeout(() => void read(), 3000);
      }
    }
    void read();
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [draft.encounterId]);

  useEffect(() => {
    if (!previewOpen || !mapId) return;
    let active = true;
    let objectUrl: string | undefined;
    void BattleMapsApi.preview(mapId, draft)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setPreviewUrl(objectUrl);
      })
      .catch(async (err) => {
        if (!active) return;
        const data: unknown = err?.response?.data;
        if (data instanceof Blob) {
          const parsed = await data
            .text()
            .then((value) => JSON.parse(value))
            .catch(() => ({}));
          if (active && parsed.message) return setPreviewError(String(parsed.message));
        }
        if (active) setPreviewError(apiErrorMessage(err));
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [previewOpen, mapId, draft]);

  function apply(next: BattleMapState) {
    setUndo((history) => [...history.slice(-19), draft]);
    update(next);
  }

  function changeToken(patch: Partial<MapToken>) {
    if (!token) return;
    const updated = { ...token, ...patch };
    Object.assign(updated, cellAt([updated.x, updated.y], draft, updated.size));
    apply({ ...draft, tokens: draft.tokens.map((item) => (item === token ? updated : item)) });
  }

  function replaceTerrain(piece: TerrainPiece) {
    const exists = terrain.some(({ id }) => id === piece.id);
    return exists ? terrain.map((item) => (item.id === piece.id ? piece : item)) : [...terrain, piece];
  }

  function changeTerrain(patch: Partial<TerrainPiece>) {
    if (!selectedPiece) return;
    const piece = { ...selectedPiece, ...patch };
    piece.width = Math.min(piece.width, draft.columns);
    piece.height = Math.min(piece.height, draft.rows);
    piece.x = clamp(piece.x, draft.columns - piece.width);
    piece.y = clamp(piece.y, draft.rows - piece.height);
    apply({ ...draft, terrain: replaceTerrain(piece) });
  }

  function removeTerrain(id: string) {
    apply({ ...draft, terrain: terrain.filter((piece) => piece.id !== id) });
    if (terrainId === id) setTerrainId(undefined);
  }

  function point(event: PointerEvent<SVGSVGElement>): MapPoint | undefined {
    const matrix = event.currentTarget.getScreenCTM();
    if (!matrix) return;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return [Math.round(clamp(p.x, draft.columns) * 100) / 100, Math.round(clamp(p.y, draft.rows) * 100) / 100];
  }

  function place(at: MapPoint): MapToken | undefined {
    const chosen = choices.find((item) => item.value === choiceId);
    const generic = choiceId === genericChoice.value;
    if (!chosen && !duplicate && !generic) return;
    const current = chosen?.playerId ? draft.tokens.find((item) => item.playerId === chosen.playerId) : undefined;
    if (current) return { ...current, ...cellAt(at, draft, current.size) };
    if (draft.tokens.length >= 40) {
      setError('The map has reached 40 tokens.');
      return;
    }
    if (generic) {
      return {
        id: crypto.randomUUID(),
        name: uniqueName('Token', draft.tokens),
        color: '#607489',
        size: 1,
        hidden: true,
        ...cellAt(at, draft),
      };
    }
    if (duplicate)
      return {
        ...duplicate,
        id: crypto.randomUUID(),
        name: uniqueName(duplicate.name, draft.tokens),
        combatantId: undefined,
        ...cellAt(at, draft, duplicate.size),
      };
    if (!chosen) return;
    return {
      ...(chosen.playerId
        ? { playerId: chosen.playerId }
        : { monsterId: chosen.monsterId, id: crypto.randomUUID(), hidden: true }),
      name: chosen.playerId ? chosen.name.trim().slice(0, 80) : uniqueName(chosen.name, draft.tokens),
      color: chosen.playerId ? playerColors[chosen.playerId % playerColors.length] : '#975748',
      size: chosen.size,
      ...cellAt(at, draft, chosen.size),
    };
  }

  function start(event: PointerEvent<SVGSVGElement>) {
    if (disabled || event.button !== 0 || gesture.current) return;
    const at = point(event);
    if (!at) return;
    const hit = (event.target as Element).closest('[data-stroke], [data-token], [data-mark]');
    const target = draft.tokens.find((item) => tokenKey(item) === hit?.getAttribute('data-token'));
    if (tool === 'erase') {
      if (target) apply({ ...draft, tokens: draft.tokens.filter((item) => target !== item) });
      else if (hit?.hasAttribute('data-stroke'))
        apply({ ...draft, strokes: draft.strokes.filter((_, i) => i !== Number(hit.getAttribute('data-stroke'))) });
      else if (hit?.hasAttribute('data-mark'))
        apply({ ...draft, marks: marks.filter((_, i) => i !== Number(hit.getAttribute('data-mark'))) });
      return;
    }
    if (tool === 'label') {
      if (label.trim() && marks.length < 120)
        apply({ ...draft, marks: [...marks, { kind: 'label', color, at, text: label.trim() }] });
      return;
    }
    if (tool === 'terrain') {
      const { x, y } = cellAt(at, draft);
      const hitTerrain = terrain.findLast(
        (item) => x >= item.x && y >= item.y && x < item.x + item.width && y < item.y + item.height,
      );
      if (terrainTool === 'erase') {
        if (hitTerrain) removeTerrain(hitTerrain.id);
        return;
      }
      const placing = terrainTool !== 'select';
      if (placing && terrain.length >= terrainLimit) {
        setError('Terrain limit reached. Remove a piece before adding another.');
        return;
      }
      const piece =
        terrainTool === 'select'
          ? hitTerrain
          : { id: crypto.randomUUID(), kind: terrainTool, x, y, width: 1, height: 1, turn: 0 };
      setTerrainId(piece?.id);
      if (!piece) return;
      gesture.current = {
        kind: 'terrain',
        pointerId: event.pointerId,
        piece,
        origin: placing ? [x, y] : [x - piece.x, y - piece.y],
        placing,
      };
    } else if (tool === 'token') {
      const picked = target ?? place(at);
      if (!picked) return;
      setSelected(tokenKey(picked));
      gesture.current = {
        kind: 'token',
        pointerId: event.pointerId,
        token: picked,
        offset: target ? [at[0] - target.x, at[1] - target.y] : [0, 0],
      };
    } else if (tool === 'draw') {
      if (draft.strokes.length >= 120 || pointCount >= 6000) {
        setError('Drawing limit reached. Erase a stroke before drawing again.');
        return;
      }
      gesture.current = { kind: 'draw', pointerId: event.pointerId, stroke: { color, points: [at] } };
    } else if (tool === 'pan') {
      const scale = event.currentTarget.getScreenCTM()?.a;
      if (!scale) return;
      gesture.current = {
        kind: 'pan',
        pointerId: event.pointerId,
        scale,
        origin: [view.x, view.y],
        client: [event.clientX, event.clientY],
      };
    } else {
      if (marks.length >= 120 && isShapeTool(tool)) {
        setError('Map shape limit reached. Erase a shape before drawing again.');
        return;
      }
      const snap = ['wall', 'door', 'area'].includes(tool) ? (at.map(Math.round) as MapPoint) : at;
      gesture.current = { kind: 'range', pointerId: event.pointerId, tool, from: snap, to: snap, color };
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    setGestureView(gesture.current);
  }

  function moved(active: Gesture, event: PointerEvent<SVGSVGElement>): Gesture {
    if (active.kind === 'pan') {
      setView({
        ...view,
        x: clamp(
          active.origin[0] - (event.clientX - active.client[0]) / active.scale,
          draft.columns * (1 - 1 / view.zoom),
        ),
        y: clamp(
          active.origin[1] - (event.clientY - active.client[1]) / active.scale,
          draft.rows * (1 - 1 / view.zoom),
        ),
      });
      return active;
    }
    const at = point(event);
    if (!at) return active;
    if (active.kind === 'token') {
      return {
        ...active,
        token: {
          ...active.token,
          ...cellAt([at[0] - active.offset[0], at[1] - active.offset[1]], draft, active.token.size),
        },
      };
    }
    if (active.kind === 'terrain') {
      const { x, y } = cellAt(at, draft);
      const [ox, oy] = active.origin;
      const bounds = active.placing
        ? { x: Math.min(ox, x), y: Math.min(oy, y), width: Math.abs(x - ox) + 1, height: Math.abs(y - oy) + 1 }
        : { x: clamp(x - ox, draft.columns - active.piece.width), y: clamp(y - oy, draft.rows - active.piece.height) };
      return { ...active, piece: { ...active.piece, ...bounds } };
    }
    if (active.kind === 'range') {
      return { ...active, to: ['wall', 'door', 'area'].includes(active.tool) ? (at.map(Math.round) as MapPoint) : at };
    }
    const points = active.stroke.points;
    const last = points[points.length - 1];
    if (points.length >= Math.min(250, 6000 - pointCount) || Math.hypot(at[0] - last[0], at[1] - last[1]) < 0.12)
      return active;
    return { ...active, stroke: { ...active.stroke, points: [...points, at] } };
  }

  function move(event: PointerEvent<SVGSVGElement>) {
    const active = gesture.current;
    if (!active || active.pointerId !== event.pointerId) return;
    gesture.current = moved(active, event);
    setGestureView(gesture.current);
  }

  function finish(event: PointerEvent<SVGSVGElement>, cancel = false) {
    const active = gesture.current;
    if (!active || active.pointerId !== event.pointerId) return;
    gesture.current = null;
    if (cancel) {
      setGestureView(null);
      return;
    }
    const ended = moved(active, event);
    const range = ended.kind === 'range' ? ended : undefined;
    setGestureView(range?.tool === 'ruler' ? range : null);
    if (ended.kind === 'draw') apply({ ...draft, strokes: [...draft.strokes, ended.stroke] });
    if (ended.kind === 'terrain') {
      const previous = terrain.find(({ id }) => id === ended.piece.id);
      if (ended.placing || previous?.x !== ended.piece.x || previous?.y !== ended.piece.y) {
        apply({ ...draft, terrain: replaceTerrain(ended.piece) });
      }
      if (ended.placing) setTerrainTool('select');
    }
    if (ended.kind === 'token') {
      apply({
        ...draft,
        tokens: [...draft.tokens.filter((item) => tokenKey(item) !== tokenKey(ended.token)), ended.token],
      });
      setDuplicate(undefined);
    }
    if (range && (range.tool === 'cover' || range.tool === 'reveal')) {
      apply({ ...draft, fog: fogOf(draft, range.from, range.to, range.tool === 'cover') });
    } else if (range && isShapeTool(range.tool) && (range.from[0] !== range.to[0] || range.from[1] !== range.to[1])) {
      apply({ ...draft, marks: [...marks, { kind: range.tool, color: range.color, from: range.from, to: range.to }] });
    }
  }

  function selectTool(next: Tool) {
    if (gesture.current) return;
    setTool(next);
    setGestureView(null);
  }

  function zoomBy(change: number) {
    const zoom = Math.min(3, Math.max(1, view.zoom + change));
    const anchorX = view.x + draft.columns / view.zoom / 2;
    const anchorY = view.y + draft.rows / view.zoom / 2;
    setView({
      zoom,
      x: clamp(anchorX - draft.columns / zoom / 2, draft.columns * (1 - 1 / zoom)),
      y: clamp(anchorY - draft.rows / zoom / 2, draft.rows * (1 - 1 / zoom)),
    });
  }

  function setFight(id?: number) {
    setEncounter(undefined);
    setEncounterError('');
    setImportResult('');
    apply({ ...draft, encounterId: id, tokens: draft.tokens.map((item) => ({ ...item, combatantId: undefined })) });
  }

  function importFight(fight: Encounter) {
    const sizes = new Map<number, number>();
    for (const option of choices) {
      if (option.monsterId && !sizes.has(option.monsterId)) sizes.set(option.monsterId, option.size);
    }
    const { tokens, added, linked, skipped } = importCombatants(draft, fight, sizes);
    if (added || linked) apply({ ...draft, tokens });
    setImportResult(
      added || linked || skipped
        ? `${added} placed · ${linked} linked${skipped ? ` · ${skipped} missing space` : ''}`
        : 'All combatants are already on the map.',
    );
  }

  const draftRef = useRef(draft);
  draftRef.current = draft;
  async function loadBackground(file?: File) {
    if (!file) return;
    const startedWith = draft;
    setLoadingBackground(true);
    try {
      const jpeg = await mapJpeg(file);
      if (draftRef.current !== startedWith)
        throw new Error('The map changed while loading the background. Select the image again.');
      apply({ ...draft, background: { jpeg, x: 0, y: 0, width: draft.columns, height: draft.rows } });
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoadingBackground(false);
    }
  }

  let drawing = draft;
  if (gestureView?.kind === 'terrain') drawing = { ...draft, terrain: replaceTerrain(gestureView.piece) };
  if (gestureView?.kind === 'draw') drawing = { ...draft, strokes: [...draft.strokes, gestureView.stroke] };
  if (gestureView?.kind === 'token')
    drawing = {
      ...draft,
      tokens: [...draft.tokens.filter((item) => tokenKey(item) !== tokenKey(gestureView.token)), gestureView.token],
    };
  const range = gestureView?.kind === 'range' ? gestureView : undefined;
  if (range?.tool === 'cover' || range?.tool === 'reveal') {
    drawing = { ...draft, fog: fogOf(draft, range.from, range.to, range.tool === 'cover') };
  } else if (range && isShapeTool(range.tool)) {
    drawing = { ...draft, marks: [...marks, { kind: range.tool, from: range.from, to: range.to, color: range.color }] };
  }
  const dirty = draft !== map?.state;
  const editing = disabled || !!gesture.current;
  const linked = encounter?.id === draft.encounterId ? encounter : undefined;
  const playerLink =
    map?.state.shareKey && map.state.shareKey === draft.shareKey
      ? ROUTES.SHARED_BATTLE_MAP.replace(':key', map.state.shareKey)
      : undefined;
  const backgroundFields: Array<{ key: Exclude<keyof MapBackground, 'jpeg'>; min: number; max: number }> = [
    { key: 'x', min: -72, max: 72 },
    { key: 'y', min: -72, max: 72 },
    { key: 'width', min: 1, max: 108 },
    { key: 'height', min: 1, max: 108 },
  ];

  return (
    <S.Page>
      {saved && map && (
        <>
          <S.Toolbar>
            <Typography.Title level={4} style={{ margin: 0 }}>
              {map.name}
            </Typography.Title>
            <Typography.Text type="secondary">5 ft per square</Typography.Text>
            <Typography.Text code>{`/battlemap id:${map.id}`}</Typography.Text>
            <Button
              disabled={saved.saving || saved.sending || !!gesture.current}
              onClick={() => void saved.reload().then(() => setUndo([]))}
            >
              {saved.conflict ? 'Reload map' : 'Refresh'}
            </Button>
            <Button
              disabled={editing}
              onClick={() => {
                setPreviewError('');
                setPreviewUrl('');
                setPreviewOpen(true);
              }}
            >
              Player preview
            </Button>
            <Button type="primary" loading={saved.sending} disabled={editing} onClick={() => void saved.send()}>
              Enviar
            </Button>
            <Typography.Text aria-live="polite" type="secondary">
              {saved.saving ? 'Saving draft…' : dirty ? 'Draft has changes' : `Draft v${map.version} saved`}
              {map.publishedVersion !== null && ` · Discord v${map.publishedVersion}`}
            </Typography.Text>
          </S.Toolbar>
          {!map.channelId && (
            <Typography.Text type="secondary">
              Run the command in the target Discord channel to link this map.
            </Typography.Text>
          )}
          <S.Toolbar>
            <Switch
              aria-label="Share live map on the site"
              checked={!!draft.shareKey}
              disabled={editing}
              onChange={(enabled) => update({ ...draft, shareKey: enabled ? crypto.randomUUID() : undefined })}
            />
            <Typography.Text>Live player view</Typography.Text>
            {playerLink && (
              <Button href={playerLink} target="_blank" rel="noreferrer">
                Open player view
              </Button>
            )}
            {playerLink && (
              <Typography.Text copyable={{ text: new URL(playerLink, window.location.origin).href }}>
                Share link
              </Typography.Text>
            )}
            {draft.shareKey !== map.state.shareKey && (
              <Typography.Text type="secondary">Saving sharing settings…</Typography.Text>
            )}
          </S.Toolbar>
        </>
      )}
      {(error || saved?.conflict) && (
        <Alert
          type="error"
          showIcon
          message={error || 'This map changed on another device.'}
          action={
            saved && !saved.conflict && dirty ? (
              <Button
                size="small"
                disabled={saved.saving || saved.sending}
                onClick={() => void saved.save().catch((e) => setError(apiErrorMessage(e)))}
              >
                Retry save
              </Button>
            ) : undefined
          }
        />
      )}
      <S.Toolbar>
        <Select
          aria-label="Map tool"
          value={tool === 'terrain' ? undefined : tool}
          placeholder="Map tool"
          virtual={false}
          style={{ width: 171 }}
          options={tools.map(([value, text]) => ({ value, label: text }))}
          onChange={selectTool}
        />
        <input type="color" aria-label="Brush color" value={color} onChange={(event) => setColor(event.target.value)} />
        {tool === 'label' && (
          <Input
            aria-label="Map label"
            value={label}
            maxLength={40}
            placeholder="Label text"
            style={{ width: 160 }}
            onChange={(event) => setLabel(event.target.value)}
          />
        )}
        <Select
          aria-label="Token source"
          placeholder="Place a token"
          showSearch
          optionFilterProp="label"
          value={choiceId}
          style={{ minWidth: 220 }}
          options={[genericChoice, ...choices]}
          onChange={(id) => {
            setChoiceId(id);
            setDuplicate(undefined);
            selectTool('token');
          }}
        />
        <Button
          disabled={editing || !undo.length}
          onClick={() => {
            update({ ...undo[undo.length - 1], shareKey: draft.shareKey });
            setUndo(undo.slice(0, -1));
          }}
        >
          Undo
        </Button>
        <Button aria-label="Zoom out" disabled={view.zoom <= 1 || !!gesture.current} onClick={() => zoomBy(-0.25)}>
          −
        </Button>
        <Button aria-label="Reset zoom" disabled={!!gesture.current} onClick={() => setView({ x: 0, y: 0, zoom: 1 })}>
          {Math.round(view.zoom * 100)}%
        </Button>
        <Button aria-label="Zoom in" disabled={view.zoom >= 3 || !!gesture.current} onClick={() => zoomBy(0.25)}>
          +
        </Button>
        <Button onClick={() => setBackgroundOpen(true)} disabled={editing}>
          Background
        </Button>
      </S.Toolbar>
      <S.Toolbar>
        <Typography.Text strong>Terrain</Typography.Text>
        <Select<TerrainKind, TerrainPaletteItem | TerrainPaletteGroup>
          aria-label="Terrain palette"
          placeholder="Add a terrain piece"
          showSearch={{ optionFilterProp: 'label' }}
          virtual={false}
          style={{ minWidth: 185 }}
          value={placingKind}
          disabled={editing}
          options={terrainPalette}
          optionRender={({ data }) =>
            data.value ? <TerrainLabel kind={data.value}>{data.label}</TerrainLabel> : data.label
          }
          labelRender={({ label }) => (placingKind ? <TerrainLabel kind={placingKind}>{label}</TerrainLabel> : label)}
          onChange={(value) => {
            setTerrainTool(value);
            selectTool('terrain');
          }}
        />
        <Button
          type={tool === 'terrain' && terrainTool === 'select' ? 'primary' : 'default'}
          aria-pressed={tool === 'terrain' && terrainTool === 'select'}
          disabled={editing || !terrain.length}
          onClick={() => {
            setTerrainTool('select');
            selectTool('terrain');
          }}
        >
          Select terrain
        </Button>
        <Button
          type={tool === 'terrain' && terrainTool === 'erase' ? 'primary' : 'default'}
          aria-pressed={tool === 'terrain' && terrainTool === 'erase'}
          disabled={editing || !terrain.length}
          onClick={() => {
            setTerrainTool('erase');
            selectTool('terrain');
          }}
        >
          Erase terrain
        </Button>
        {tool === 'terrain' && terrainTool === 'erase' && (
          <Typography.Text type="secondary">Click a piece to remove it. Use Undo to restore it.</Typography.Text>
        )}
        {tool === 'terrain' && terrainTool !== 'select' && terrainTool !== 'erase' && (
          <Typography.Text type="secondary">Click to place or drag to set the size.</Typography.Text>
        )}
        {tool === 'terrain' && terrainTool === 'select' && terrain.length > 0 && (
          <Select<string, { value: string; kind: TerrainKind; label: string }>
            aria-label="Terrain on the map"
            placeholder="Find a placed piece"
            showSearch={{ optionFilterProp: 'label' }}
            allowClear
            disabled={editing}
            style={{ minWidth: 200 }}
            value={selectedPiece?.id}
            options={terrain.map(({ id, kind, x, y }) => ({
              value: id,
              kind,
              label: `${terrainNames[kind]} · ${x + 1}, ${y + 1}`,
            }))}
            optionRender={({ data }) => <TerrainLabel kind={data.kind}>{data.label}</TerrainLabel>}
            labelRender={({ label }) =>
              selectedPiece ? <TerrainLabel kind={selectedPiece.kind}>{label}</TerrainLabel> : label
            }
            onChange={setTerrainId}
          />
        )}
        {tool === 'terrain' && terrainTool === 'select' && selectedPiece && (
          <>
            <TerrainLabel kind={selectedPiece.kind}>{terrainNames[selectedPiece.kind]}</TerrainLabel>
            {(['width', 'height'] as const).map((key) => (
              <label key={key}>
                {key === 'width' ? 'Width ' : 'Height '}
                <InputNumber
                  aria-label={`Terrain ${key}`}
                  value={selectedPiece[key]}
                  min={1}
                  max={key === 'width' ? draft.columns : draft.rows}
                  precision={0}
                  style={{ width: 64 }}
                  disabled={editing}
                  onChange={(value) => {
                    if (value && value !== selectedPiece[key]) changeTerrain({ [key]: value });
                  }}
                />
              </label>
            ))}
            <Button
              disabled={editing}
              onClick={() =>
                changeTerrain({
                  turn: (selectedPiece.turn + 1) % 4,
                  width: selectedPiece.height,
                  height: selectedPiece.width,
                })
              }
            >
              Rotate terrain
            </Button>
            <Button disabled={editing} onClick={() => removeTerrain(selectedPiece.id)}>
              Remove terrain
            </Button>
          </>
        )}
      </S.Toolbar>
      {(tool === 'cover' || tool === 'reveal') && (
        <S.Toolbar>
          <Button
            disabled={editing}
            onClick={() => apply({ ...draft, fog: Array.from({ length: draft.columns * draft.rows }, (_, i) => i) })}
          >
            Cover all
          </Button>
          <Button disabled={editing} onClick={() => apply({ ...draft, fog: [] })}>
            Reveal all
          </Button>
        </S.Toolbar>
      )}
      {duplicate && <Typography.Text type="secondary">Click an empty square to place the copy.</Typography.Text>}
      <S.Board>
        <BattleMapDrawing
          state={drawing}
          encounter={linked}
          selected={selected}
          selectedTerrain={tool === 'terrain' && terrainTool === 'select' ? terrainId : undefined}
          view={view}
          ruler={range?.tool === 'ruler' ? range : undefined}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={finish}
          onPointerCancel={(event) => finish(event, true)}
        />
      </S.Board>
      <S.Toolbar>
        {saved && (
          <>
            <Select
              aria-label="Linked encounter"
              placeholder="Link a combat encounter"
              allowClear
              value={draft.encounterId}
              disabled={editing}
              style={{ minWidth: 225 }}
              options={encounters.map((item) => ({ label: item.name, value: item.id }))}
              onChange={setFight}
              onOpenChange={(open) => {
                if (open) refreshEncounters?.();
              }}
            />
            <Button
              disabled={editing || !linked}
              onClick={() => {
                if (linked) importFight(linked);
              }}
            >
              Bring in combatants
            </Button>
          </>
        )}
        <Select
          aria-label="Token on the map"
          placeholder="Select a token"
          allowClear
          value={token ? selected : undefined}
          style={{ minWidth: 160 }}
          options={draft.tokens.map((item) => ({ label: item.name, value: tokenKey(item) }))}
          onChange={setSelected}
        />
        {encounterError && draft.encounterId && <Typography.Text type="warning">{encounterError}</Typography.Text>}
        {importResult && (
          <Typography.Text aria-live="polite" type="secondary">
            {importResult}
          </Typography.Text>
        )}
      </S.Toolbar>
      {token && (
        <S.Toolbar>
          {token.id && !token.monsterId ? (
            <Input
              key={`${token.id}:${token.name}`}
              aria-label="Token name"
              defaultValue={token.name}
              maxLength={80}
              style={{ width: 185 }}
              disabled={editing}
              onBlur={(event) => {
                const name = event.currentTarget.value.trim() || token.name;
                event.currentTarget.value = name;
                if (name !== token.name) changeToken({ name });
              }}
              onPressEnter={(event) => event.currentTarget.blur()}
            />
          ) : (
            <Typography.Text strong>{token.name}</Typography.Text>
          )}
          <Typography.Text type="secondary">Footprint</Typography.Text>
          <InputNumber
            aria-label="Token size in squares"
            min={1}
            max={6}
            precision={0}
            value={token.size ?? 1}
            disabled={editing}
            onChange={(size) => {
              if (size !== null) changeToken({ size });
            }}
          />
          <Switch
            aria-label="Hide token from players"
            checked={!!token.hidden}
            checkedChildren="Hidden"
            unCheckedChildren="Revealed"
            disabled={editing}
            onChange={(hidden) => changeToken({ hidden })}
          />
          {token.id && (
            <Button
              disabled={editing}
              onClick={() => {
                setDuplicate(token);
                setChoiceId(undefined);
                selectTool('token');
              }}
            >
              Duplicate
            </Button>
          )}
          {linked && (
            <Select
              aria-label="Linked combatant"
              placeholder="Link token to combatant"
              allowClear
              value={token.combatantId}
              disabled={editing}
              style={{ minWidth: 200 }}
              onChange={(combatantId) => changeToken({ combatantId })}
              options={linked.state.combatants.map((item) => ({ value: item.id, label: item.name }))}
            />
          )}
          <Button
            disabled={editing}
            onClick={() => apply({ ...draft, tokens: draft.tokens.filter((item) => item !== token) })}
          >
            Remove token
          </Button>
        </S.Toolbar>
      )}
      <Modal title="Player preview" open={previewOpen} footer={null} onCancel={() => setPreviewOpen(false)} width={820}>
        {previewError ? (
          <Alert type="error" message={previewError} />
        ) : previewUrl ? (
          <S.PreviewImage src={previewUrl} alt="The battle map as it will appear on Discord" />
        ) : (
          <Spin />
        )}
      </Modal>
      <Modal title="Map background" open={backgroundOpen} footer={null} onCancel={() => setBackgroundOpen(false)}>
        <S.Page>
          <input
            type="file"
            accept="image/*"
            aria-label="Upload map background"
            disabled={loadingBackground || editing}
            onChange={(event) => {
              void loadBackground(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
          {loadingBackground && <Spin />}
          {draft.background && (
            <S.Toolbar>
              {backgroundFields.map(({ key, min, max }) => (
                <label key={key}>
                  {key} in squares{' '}
                  <InputNumber
                    aria-label={key}
                    min={min}
                    max={max}
                    step={0.25}
                    value={draft.background?.[key]}
                    disabled={editing}
                    onChange={(value) => {
                      if (draft.background && value !== null)
                        apply({ ...draft, background: { ...draft.background, [key]: value } });
                    }}
                  />
                </label>
              ))}
              <Button disabled={editing} onClick={() => apply({ ...draft, background: undefined })}>
                Remove background
              </Button>
            </S.Toolbar>
          )}
        </S.Page>
      </Modal>
    </S.Page>
  );
}
