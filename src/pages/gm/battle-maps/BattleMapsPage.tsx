import { Alert, Button, Input, InputNumber, Select, Spin, Typography } from 'antd';
import { useEffect, useId, useRef, useState, type PointerEvent } from 'react';

import {
  type BattleMap,
  BattleMapsApi,
  type BattleMapState,
  type MapPoint,
  type MapStroke,
  type MapToken,
} from '@app/api/battle-maps.api';
import { PlayersApi } from '@app/api/rpg.api';
import type { Player } from '@app/types/rpg';
import { apiErrorMessage } from '@app/utils/api-error';

import * as S from './BattleMaps.styles';
import { useBattleMapDraft } from './useBattleMapDraft';

// theme-isolation-ignore-file The drawing's palette is an exported asset, including the PNG sent to Discord.
const defaultInk = '#e4bb77';
const tokenColors = ['#37558c', '#85502e', '#4d6b45', '#795080', '#973e50', '#306d72'];
type Tool = 'draw' | 'erase' | 'token';
type Gesture =
  | { kind: 'draw'; pointerId: number; stroke: MapStroke }
  | { kind: 'token'; pointerId: number; token: MapToken };

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join('');
}

function Editor({ initial, players }: { initial: BattleMap; players: Player[] }) {
  const { map, draft, update, save, reload, send, saving, sending, conflict, error, setError } =
    useBattleMapDraft(initial);
  const [tool, setTool] = useState<Tool>('draw');
  const [color, setColor] = useState(defaultInk);
  const [playerId, setPlayerId] = useState<number>();
  const [preview, setPreview] = useState<Gesture | null>(null);
  const [undo, setUndo] = useState<BattleMapState[]>([]);
  const gesture = useRef<Gesture | null>(null);
  const grid = useId();

  function point(event: PointerEvent<SVGSVGElement>): MapPoint | null {
    const root = event.currentTarget;
    const matrix = root.getScreenCTM();
    if (!matrix) return null;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return [
      Math.round(Math.max(0, Math.min(draft.columns, p.x)) * 100) / 100,
      Math.round(Math.max(0, Math.min(draft.rows, p.y)) * 100) / 100,
    ];
  }

  function apply(next: BattleMapState) {
    setUndo((items) => [...items.slice(-19), draft]);
    update(next);
  }

  function position([x, y]: MapPoint) {
    return { x: Math.min(draft.columns - 1, Math.floor(x)), y: Math.min(draft.rows - 1, Math.floor(y)) };
  }

  function start(event: PointerEvent<SVGSVGElement>) {
    if (sending || conflict || event.button !== 0 || gesture.current) return;
    const at = point(event);
    if (!at) return;
    const hit = (event.target as Element).closest('[data-stroke], [data-token]');
    const targetToken = draft.tokens.find((token) => token.playerId === Number(hit?.getAttribute('data-token')));
    if (tool === 'erase') {
      if (targetToken) apply({ ...draft, tokens: draft.tokens.filter((t) => t !== targetToken) });
      else if (hit?.hasAttribute('data-stroke'))
        apply({ ...draft, strokes: draft.strokes.filter((_, i) => i !== Number(hit.getAttribute('data-stroke'))) });
      return;
    }
    if (tool === 'draw' && targetToken) return;
    if (tool === 'draw') {
      if (draft.strokes.length >= 120 || draft.strokes.reduce((sum, stroke) => sum + stroke.points.length, 0) >= 6000)
        return setError('Drawing limit reached. Erase a stroke before drawing again.');
      gesture.current = { kind: 'draw', pointerId: event.pointerId, stroke: { color, points: [at] } };
    } else {
      const token = targetToken ?? draft.tokens.find((t) => t.playerId === playerId);
      const player = players.find((candidate) => candidate.id === playerId);
      const newToken =
        player && draft.tokens.length < 40
          ? { playerId: player.id, name: player.name, color: tokenColors[player.id % tokenColors.length] }
          : null;
      const picked = token ?? newToken;
      if (!picked) return;
      gesture.current = {
        kind: 'token',
        pointerId: event.pointerId,
        token: { ...picked, ...position(at) },
      };
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    setPreview(gesture.current);
  }

  function move(event: PointerEvent<SVGSVGElement>) {
    const active = gesture.current;
    if (!active || active.pointerId !== event.pointerId) return;
    const at = point(event);
    if (!at) return;
    if (active.kind === 'draw') {
      const points = active.stroke.points;
      const [x, y] = points[points.length - 1];
      const limit = Math.min(250, 6000 - draft.strokes.reduce((sum, stroke) => sum + stroke.points.length, 0));
      if (points.length >= limit || Math.hypot(x - at[0], y - at[1]) < 0.12) return;
      gesture.current = { ...active, stroke: { ...active.stroke, points: [...points, at] } };
    } else {
      gesture.current = { ...active, token: { ...active.token, ...position(at) } };
    }
    setPreview(gesture.current);
  }

  function finish(event: PointerEvent<SVGSVGElement>, cancel = false) {
    const active = gesture.current;
    if (!active || active.pointerId !== event.pointerId) return;
    gesture.current = null;
    setPreview(null);
    if (cancel) return;
    if (active.kind === 'draw') apply({ ...draft, strokes: [...draft.strokes, active.stroke] });
    else {
      const at = point(event);
      const token = at ? { ...active.token, ...position(at) } : active.token;
      const tokens = draft.tokens.filter((value) => value.playerId !== token.playerId);
      apply({ ...draft, tokens: [...tokens, token] });
    }
  }

  const strokes = preview?.kind === 'draw' ? [...draft.strokes, preview.stroke] : draft.strokes;
  const tokens =
    preview?.kind === 'token'
      ? [...draft.tokens.filter((t) => t.playerId !== preview.token.playerId), preview.token]
      : draft.tokens;
  const dirty = draft !== map.state;

  return (
    <S.Page>
      <S.Toolbar>
        <Typography.Title level={4} style={{ margin: 0 }}>
          {map.name}
        </Typography.Title>
        <Typography.Text type="secondary">5 ft per square</Typography.Text>
        <Typography.Text code>{`/battlemap id:${map.id}`}</Typography.Text>
        <Button disabled={saving || sending} onClick={() => void reload().then(() => setUndo([]))}>
          {conflict ? 'Reload map' : 'Refresh'}
        </Button>
        <Button type="primary" loading={sending} disabled={conflict || !!preview} onClick={() => void send()}>
          Enviar
        </Button>
        <Typography.Text aria-live="polite" type="secondary">
          {saving ? 'Saving draft…' : dirty ? 'Draft has changes' : `Draft v${map.version} saved`}
          {map.publishedVersion !== null && ` · Discord v${map.publishedVersion}`}
        </Typography.Text>
      </S.Toolbar>
      {!map.channelId && (
        <Typography.Text type="secondary">
          Run the command in your Discord channel once to link it. Enviar publishes or replaces its image.
        </Typography.Text>
      )}
      {(error || conflict) && (
        <Alert
          type="error"
          showIcon
          message={error || 'This map changed on another device.'}
          action={
            !conflict && dirty ? (
              <Button
                size="small"
                disabled={saving || sending}
                onClick={() => void save().catch((e) => setError(apiErrorMessage(e)))}
              >
                Retry save
              </Button>
            ) : undefined
          }
        />
      )}
      <S.Toolbar>
        <Button type={tool === 'draw' ? 'primary' : 'default'} onClick={() => setTool('draw')}>
          Draw
        </Button>
        <Button type={tool === 'erase' ? 'primary' : 'default'} onClick={() => setTool('erase')}>
          Erase
        </Button>
        <Button type={tool === 'token' ? 'primary' : 'default'} onClick={() => setTool('token')}>
          Move tokens
        </Button>
        <input type="color" aria-label="Brush color" value={color} onChange={(e) => setColor(e.target.value)} />
        <Select
          aria-label="Player token"
          placeholder="Place a player"
          value={playerId}
          style={{ minWidth: 160 }}
          options={players.map((player) => ({ label: player.name, value: player.id }))}
          onChange={(id) => {
            setPlayerId(id);
            setTool('token');
          }}
        />
        <Button
          disabled={!undo.length || sending || conflict || !!preview}
          onClick={() => {
            update(undo[undo.length - 1]);
            setUndo(undo.slice(0, -1));
          }}
        >
          Undo
        </Button>
      </S.Toolbar>
      <S.Board>
        <svg
          aria-label="Battle map drawing grid"
          viewBox={`0 0 ${draft.columns} ${draft.rows}`}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={finish}
          onPointerCancel={(e) => finish(e, true)}
          onLostPointerCapture={(e) => finish(e, true)}
        >
          <defs>
            <pattern id={grid} width="1" height="1" patternUnits="userSpaceOnUse">
              <path d="M 1 0 H 0 V 1" fill="none" stroke="#56637b" strokeWidth="0.0333" />
            </pattern>
          </defs>
          <rect width={draft.columns} height={draft.rows} fill="#172233" />
          <rect width={draft.columns} height={draft.rows} fill={`url(#${grid})`} />
          {strokes.map(({ color: strokeColor, points }, index) =>
            points.length === 1 ? (
              <circle
                key={index}
                data-stroke={index}
                cx={points[0][0]}
                cy={points[0][1]}
                r={0.0694}
                fill={strokeColor}
              />
            ) : (
              <polyline
                key={index}
                data-stroke={index}
                points={points.map(([x, y]) => `${x},${y}`).join(' ')}
                fill="none"
                stroke={strokeColor}
                strokeWidth={0.139}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ),
          )}
          {tokens.map((token) => (
            <g
              key={token.playerId}
              data-token={token.playerId}
              transform={`translate(${token.x + 0.5} ${token.y + 0.5})`}
            >
              <title>{token.name}</title>
              <circle r={0.361} fill={token.color} stroke="#ffffff" strokeWidth={0.042} />
              <text
                y={0.111}
                textAnchor="middle"
                fontFamily="sans-serif"
                fontSize={0.306}
                fontWeight="bold"
                fill="#ffffff"
              >
                {initials(token.name)}
              </text>
            </g>
          ))}
        </svg>
      </S.Board>
    </S.Page>
  );
}

export default function BattleMapsPage() {
  const [maps, setMaps] = useState<Omit<BattleMap, 'state'>[]>([]);
  const [id, setId] = useState<number>();
  const [loaded, setLoaded] = useState<BattleMap>();
  const [players, setPlayers] = useState<Player[]>([]);
  const [name, setName] = useState('');
  const [columns, setColumns] = useState(24);
  const [rows, setRows] = useState(18);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void Promise.all([BattleMapsApi.list(), PlayersApi.list()])
      .then(([available, roster]) => {
        if (!active) return;
        setMaps(available);
        setPlayers(roster.filter((player) => player.visible));
        setId((current) => current ?? available[0]?.id);
      })
      .catch((err) => {
        if (active) setError(apiErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!id) return;
    let active = true;
    void BattleMapsApi.get(id)
      .then((map) => {
        if (active) setLoaded(map);
      })
      .catch((err) => {
        if (active) setError(apiErrorMessage(err));
      });
    return () => {
      active = false;
    };
  }, [id]);

  async function create() {
    setError('');
    setCreating(true);
    try {
      const map = await BattleMapsApi.create(name.trim(), columns, rows);
      setMaps((list) => [map, ...list]);
      setLoaded(map);
      setId(map.id);
      setName('');
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setCreating(false);
    }
  }

  return (
    <S.Page>
      <Typography.Title level={2}>Battle Maps</Typography.Title>
      {error && <Alert type="error" showIcon message={error} />}
      <S.Toolbar>
        <Select
          aria-label="Saved map"
          placeholder="Saved maps"
          style={{ minWidth: 200 }}
          value={id}
          onChange={(value) => {
            setError('');
            setId(value);
          }}
          options={maps.map((map) => ({ value: map.id, label: map.name }))}
        />
        <Input
          aria-label="Map name"
          placeholder="New map name"
          maxLength={100}
          value={name}
          style={{ width: 200 }}
          onChange={(e) => setName(e.target.value)}
        />
        <InputNumber
          aria-label="Columns"
          min={8}
          max={36}
          value={columns}
          onChange={(value) => setColumns(value ?? 24)}
        />
        <InputNumber aria-label="Rows" min={8} max={36} value={rows} onChange={(value) => setRows(value ?? 18)} />
        <Button disabled={!name.trim()} loading={creating} onClick={() => void create()}>
          Create map
        </Button>
      </S.Toolbar>
      {loading || (id && loaded?.id !== id && !error) ? <Spin /> : null}
      {loaded && loaded.id === id && <Editor key={id} initial={loaded} players={players} />}
    </S.Page>
  );
}
