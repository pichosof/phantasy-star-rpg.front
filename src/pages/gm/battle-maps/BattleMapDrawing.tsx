import { useId, type PointerEventHandler } from 'react';

import { terrainTransform } from '@app/api/battle-map-terrain';
import type { BattleMapState, MapMark, MapPoint } from '@app/api/battle-maps.api';
import type { Encounter } from '@app/api/encounters.api';

import { tokenKey } from './battle-map-geometry';
import { BattleMapTerrainArt } from './BattleMapTerrainArt';

// theme-isolation-ignore-file The drawing palette represents the artwork shared with Discord.
function Mark({ mark }: { mark: MapMark }) {
  if (mark.kind === 'label') {
    return (
      <text
        x={mark.at[0]}
        y={mark.at[1]}
        fill={mark.color}
        fontSize={0.444}
        fontWeight="bold"
        fontFamily="sans-serif"
        textAnchor="middle"
      >
        {mark.text}
      </text>
    );
  }
  const [ax, ay] = mark.from;
  const [bx, by] = mark.to;
  const dx = bx - ax;
  const dy = by - ay;
  const region = { fill: mark.color, fillOpacity: 0.27, stroke: mark.color, strokeWidth: 0.056 };
  if (mark.kind === 'area')
    return <rect x={Math.min(ax, bx)} y={Math.min(ay, by)} width={Math.abs(dx)} height={Math.abs(dy)} {...region} />;
  if (mark.kind === 'burst') return <circle cx={ax} cy={ay} r={Math.hypot(dx, dy)} {...region} />;
  if (mark.kind === 'cone')
    return <polygon points={`${ax},${ay} ${bx - dy},${by + dx} ${bx + dy},${by - dx}`} {...region} />;
  const thickness = mark.kind === 'wall' ? 7 : mark.kind === 'line' ? 24 : 4;
  return (
    <line
      x1={ax}
      y1={ay}
      x2={bx}
      y2={by}
      stroke={mark.color}
      strokeWidth={thickness / 36}
      strokeDasharray={mark.kind === 'door' ? '0.194 0.111' : undefined}
      strokeOpacity={mark.kind === 'line' ? 0.52 : 1}
    />
  );
}

interface DrawingProps {
  state: BattleMapState;
  encounter?: Encounter;
  selected?: string;
  selectedTerrain?: string;
  view: { x: number; y: number; zoom: number };
  ruler?: { from: MapPoint; to: MapPoint };
  onPointerDown?: PointerEventHandler<SVGSVGElement>;
  onPointerMove?: PointerEventHandler<SVGSVGElement>;
  onPointerUp?: PointerEventHandler<SVGSVGElement>;
  onPointerCancel?: PointerEventHandler<SVGSVGElement>;
}

export function BattleMapDrawing({
  state,
  encounter,
  selected,
  selectedTerrain,
  view,
  ruler,
  ...pointer
}: DrawingProps) {
  const grid = useId();
  const { columns, rows, strokes, tokens, background, fog, marks } = state;
  const active =
    encounter?.status === 'active' && encounter.state.round > 0
      ? encounter.state.combatants[encounter.state.turn]?.id
      : undefined;
  const defeated = new Set(encounter?.state.combatants.filter((item) => item.defeated).map((item) => item.id));

  return (
    <svg
      aria-label="Battle map drawing grid"
      viewBox={`${view.x} ${view.y} ${columns / view.zoom} ${rows / view.zoom}`}
      {...pointer}
      onLostPointerCapture={pointer.onPointerCancel}
    >
      <defs>
        <pattern id={grid} width="1" height="1" patternUnits="userSpaceOnUse">
          <path d="M 1 0 H 0 V 1" fill="none" stroke="#56637b" strokeWidth="0.0333" />
        </pattern>
      </defs>
      <rect width={columns} height={rows} fill="#172233" />
      {background && (
        <image
          href={`data:image/jpeg;base64,${background.jpeg}`}
          x={background.x}
          y={background.y}
          width={background.width}
          height={background.height}
          preserveAspectRatio="none"
          pointerEvents="none"
        />
      )}
      {state.terrain?.map((piece) => (
        <g key={piece.id} transform={terrainTransform(piece)} data-terrain={piece.kind} pointerEvents="none">
          <BattleMapTerrainArt kind={piece.kind} />
        </g>
      ))}
      <rect width={columns} height={rows} fill={`url(#${grid})`} />
      {state.terrain
        ?.filter(({ id }) => id === selectedTerrain)
        .map(({ id, x, y, width, height }) => (
          <rect
            key={id}
            {...{ x, y, width, height }}
            fill="none"
            stroke="#ffd86a"
            strokeWidth=".08"
            pointerEvents="none"
          />
        ))}
      {strokes.map(({ color, points }, index) =>
        points.length === 1 ? (
          <circle key={index} data-stroke={index} cx={points[0][0]} cy={points[0][1]} r={0.0694} fill={color} />
        ) : (
          <polyline
            key={index}
            data-stroke={index}
            points={points.map(([x, y]) => `${x},${y}`).join(' ')}
            fill="none"
            stroke={color}
            strokeWidth={0.139}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ),
      )}
      {marks?.map((mark, i) => (
        <g key={i} data-mark={i}>
          <Mark mark={mark} />
        </g>
      ))}
      {fog?.map((index) => (
        <rect
          key={index}
          x={index % columns}
          y={Math.floor(index / columns)}
          width={1}
          height={1}
          fill="#0b111c"
          opacity={0.57}
          pointerEvents="none"
        />
      ))}
      {tokens.map((token) => {
        const key = tokenKey(token);
        const size = token.size ?? 1;
        const radius = 0.361 * size;
        const acting = !!token.combatantId && token.combatantId === active;
        const down = token.combatantId && defeated.has(token.combatantId);
        const number = / #(\d+)$/.exec(token.name)?.[1];
        const label =
          token.name
            .replace(/ #\d+$/, '')
            .trim()
            .split(/\s+/)
            .slice(0, number ? 1 : 2)
            .map((word) => Array.from(word)[0])
            .join('') + (number ?? '');
        return (
          <g
            key={key}
            data-token={key}
            opacity={token.hidden ? 0.63 : 1}
            transform={`translate(${token.x + size / 2} ${token.y + size / 2})`}
          >
            <title>
              {token.name}
              {token.hidden ? ' (hidden)' : ''}
            </title>
            <circle
              r={radius}
              fill={token.color}
              stroke={acting ? '#ffd86a' : '#ffffff'}
              strokeWidth={acting || selected === key ? 0.11 : 0.042}
              strokeDasharray={token.hidden ? '.12 .08' : undefined}
            />
            <text
              y={0.111 * size}
              textAnchor="middle"
              fontFamily="sans-serif"
              fontSize={0.306 * size}
              fontWeight="bold"
              fill="#ffffff"
              pointerEvents="none"
            >
              {label}
            </text>
            {down && (
              <path
                d={`M -${radius * 0.7} -${radius * 0.7} L ${radius * 0.7} ${radius * 0.7} M ${radius * 0.7} -${radius * 0.7} L -${radius * 0.7} ${radius * 0.7}`}
                stroke="#ff7979"
                strokeWidth=".0833"
                pointerEvents="none"
              />
            )}
          </g>
        );
      })}
      {ruler && (
        <g pointerEvents="none">
          <line
            x1={ruler.from[0]}
            y1={ruler.from[1]}
            x2={ruler.to[0]}
            y2={ruler.to[1]}
            stroke="#ffd86a"
            strokeWidth=".07"
            strokeDasharray=".16 .1"
          />
          <text
            x={(ruler.from[0] + ruler.to[0]) / 2}
            y={(ruler.from[1] + ruler.to[1]) / 2 - 0.2}
            fill="#ffd86a"
            fontSize=".45"
            fontWeight="bold"
            textAnchor="middle"
          >
            {Math.round(Math.hypot(ruler.to[0] - ruler.from[0], ruler.to[1] - ruler.from[1]) * 5)} ft
          </text>
        </g>
      )}
    </svg>
  );
}
