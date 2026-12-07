import { Alert, Button, Checkbox, Input, InputNumber, Select, Typography } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { BattleMapsApi, type BattleMapState } from '@app/api/battle-maps.api';
import { ROUTES } from '@app/constants/routes';
import { decorByPreset, decorOptions } from '@app/generators/battlefield-decor';
import {
  battlefieldPresets,
  battlefieldDefaults,
  generateBattlefield,
  type BattlefieldOptions,
  type BattlefieldPreset,
} from '@app/generators/battlefields';
import { isTechnology, technologyProfiles } from '@app/generators/battlefield-technology';
import { newSeed } from '@app/generators/engine';
import { apiErrorMessage } from '@app/utils/api-error';

import { BattleMapDraftEditor, type TokenChoice } from './BattleMapEditor';
import { TerrainLabel } from './BattleMapTerrainArt';
import * as S from './BattleMaps.styles';
import { loadTokenChoices } from './battle-map-token-choices';

const fields = [
  { key: 'columns', label: 'Columns', min: 8, max: 36 },
  { key: 'rows', label: 'Rows', min: 8, max: 36 },
  { key: 'seed', label: 'Seed', min: 0, max: 4294967295 },
  { key: 'density', label: 'Obstacle density (%)', min: 0, max: 100 },
  { key: 'routeWidth', label: 'Route width (squares)', min: 1, max: 6 },
  { key: 'openSpace', label: 'Open space (%)', min: 0, max: 70 },
  { key: 'water', label: 'Water / ice (%)', min: 0, max: 100 },
] as const;
const featureFields = [
  { key: 'dens', label: 'Burrows', max: 12 },
  { key: 'wells', label: 'Wells', max: 12 },
  { key: 'cliffs', label: 'Cliff sections', max: 12 },
  { key: 'ruins', label: 'Ruins', max: 12 },
  { key: 'houseDensity', label: 'House density (%)', max: 100 },
] as const;

function presetSettings(preset: BattlefieldPreset) {
  return { ...battlefieldDefaults(preset), decor: decorByPreset[preset].slice(0, preset === 'oasis' ? 4 : 2) };
}

export default function ProceduralBattleMapsPage() {
  const [params] = useSearchParams();
  const source = Number(params.get('from'));
  const navigate = useNavigate();
  const [options, setOptions] = useState<BattlefieldOptions>(() => ({
    ...presetSettings('oasis'),
    columns: 24,
    rows: 18,
    seed: newSeed(),
    density: 55,
    routeWidth: 2,
    openSpace: 30,
  }));
  const [preview, setPreview] = useState<{
    initial: BattleMapState;
    draft: BattleMapState;
    options: BattlefieldOptions;
    revision: number;
  }>();
  const [choices, setChoices] = useState<TokenChoice[]>([]);
  const [incompleteChoices, setIncompleteChoices] = useState(false);
  const [name, setName] = useState('');
  const [loadingSource, setLoadingSource] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const techPreset = isTechnology(options.preset) ? options.preset : undefined;
  const land = !techPreset && options.preset !== 'ocean';
  const features = options.features ?? battlefieldDefaults(options.preset).features;
  const hasPreview = Boolean(preview);

  useEffect(() => {
    if (!hasPreview) return;
    let active = true;
    void loadTokenChoices().then(({ choices, incomplete }) => {
      if (!active) return;
      setChoices(choices);
      setIncompleteChoices(incomplete);
    });
    return () => {
      active = false;
    };
  }, [hasPreview]);

  useEffect(() => {
    if (!Number.isSafeInteger(source) || source <= 0) return;
    let active = true;
    setLoadingSource(true);
    void BattleMapsApi.get(source)
      .then(({ state }) => {
        if (!active) return;
        const generation = state.generation;
        if (
          !generation ||
          (generation.version !== 1 && generation.version !== 2) ||
          !Object.hasOwn(battlefieldPresets, generation.preset)
        ) {
          setError('This map has no supported generation settings.');
          return;
        }
        const restored: BattlefieldOptions = {
          ...generation,
          version: generation.version,
          preset: generation.preset as BattlefieldPreset,
        };
        setOptions(restored);
        const initial = generateBattlefield(restored);
        setPreview((current) => ({
          initial,
          draft: initial,
          options: restored,
          revision: (current?.revision ?? 0) + 1,
        }));
      })
      .catch((err) => {
        if (active) setError(apiErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoadingSource(false);
      });
    return () => {
      active = false;
    };
  }, [source]);

  function change(patch: Partial<BattlefieldOptions>) {
    setOptions((current) => ({ ...current, ...patch, version: 2 }));
  }

  function startPreview(blank = false) {
    if (preview && preview.initial !== preview.draft && !window.confirm('Replace this preview and discard its edits?'))
      return;
    const initial = blank
      ? { columns: options.columns, rows: options.rows, strokes: [], tokens: [] }
      : generateBattlefield(options);
    setPreview((current) => ({ initial, draft: initial, options, revision: (current?.revision ?? 0) + 1 }));
  }

  async function create() {
    if (!preview || !name.trim() || pending.current) return;
    pending.current = true;
    setSaving(true);
    setError('');
    try {
      const map = await BattleMapsApi.createFromDraft(name.trim(), preview.draft);
      void navigate(`${ROUTES.GM_BATTLE_MAPS}?map=${map.id}`);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return (
    <S.Page>
      <Typography.Title level={2}>Procedural Battle Maps</Typography.Title>
      {error && <Alert type="error" showIcon message={error} />}
      <S.Toolbar>
        <Select<BattlefieldPreset>
          aria-label="Terrain preset"
          showSearch={{ optionFilterProp: 'label' }}
          virtual={false}
          value={options.preset}
          style={{ minWidth: 210 }}
          disabled={loadingSource || saving}
          options={Object.entries(battlefieldPresets).map(([value, { label }]) => ({ value, label }))}
          onChange={(preset) => change(presetSettings(preset))}
        />
        {fields
          .filter(({ key }) => key !== 'water' || battlefieldPresets[options.preset].water !== null)
          .filter(({ key }) => options.preset !== 'ocean' || !['routeWidth', 'openSpace'].includes(key))
          .filter(({ key }) => options.preset !== 'oasis' || key !== 'routeWidth')
          .map(({ key, label, min, max }) => (
            <label key={key}>
              <Typography.Text>{label} </Typography.Text>
              <InputNumber
                aria-label={label}
                min={min}
                max={max}
                precision={0}
                value={options[key]}
                disabled={loadingSource || saving}
                style={{ width: key === 'seed' ? 132 : 68 }}
                onChange={(value) => {
                  if (value !== null) change({ [key]: Math.max(min, Math.min(max, Math.round(value))) });
                }}
              />
            </label>
          ))}
      </S.Toolbar>
      {options.version === 1 && (
        <Alert type="info" showIcon message="This map uses generator v1. Changing a setting switches to v2." />
      )}
      {land && (
        <>
          <S.Toolbar>
            <Typography.Text strong>Terrain features</Typography.Text>
            {options.preset !== 'city' && (
              <Select
                aria-label="Landform"
                style={{ width: 156 }}
                value={options.landform ?? 'varied'}
                disabled={loadingSource || saving}
                options={[
                  { value: 'varied', label: 'Varied terrain' },
                  { value: 'open', label: 'Open terrain' },
                  { value: 'rugged', label: 'Rugged terrain' },
                ]}
                onChange={(landform) => change({ landform })}
              />
            )}
            {featureFields.map(({ key, label, max }) => (
              <label key={key}>
                <Typography.Text>{label} </Typography.Text>
                <InputNumber
                  aria-label={label}
                  value={features[key]}
                  min={0}
                  max={max}
                  precision={0}
                  style={{ width: 64 }}
                  disabled={loadingSource || saving}
                  onChange={(value) => {
                    if (value !== null) change({ features: { ...features, [key]: Math.max(0, Math.min(max, value)) } });
                  }}
                />
              </label>
            ))}
          </S.Toolbar>
          <Typography.Text type="secondary">Features fill available land outside paths and clearings.</Typography.Text>
        </>
      )}
      {techPreset && (
        <S.Toolbar>
          <Typography.Text strong>Structure condition</Typography.Text>
          <Select
            aria-label="Structure condition"
            style={{ width: 175 }}
            disabled={loadingSource || saving}
            value={options.condition ?? technologyProfiles[techPreset].condition}
            options={[
              { value: 'intact', label: 'Intact' },
              { value: 'worn', label: 'Worn' },
              { value: 'ruined', label: 'Partially collapsed' },
            ]}
            onChange={(condition) => change({ condition })}
          />
        </S.Toolbar>
      )}
      <S.Toolbar>
        <Typography.Text strong>Auto-place elements</Typography.Text>
        <Checkbox.Group
          aria-label="Auto-place elements"
          disabled={loadingSource || saving}
          options={decorByPreset[options.preset].map((kind) => ({
            label: <TerrainLabel kind={kind}>{decorOptions[kind]}</TerrainLabel>,
            value: kind,
          }))}
          value={options.decor ?? []}
          onChange={(decor) => change({ decor })}
        />
        {options.decor === undefined && (
          <Button
            disabled={loadingSource || saving}
            onClick={() => change({ decor: presetSettings(options.preset).decor })}
          >
            Use suggested elements
          </Button>
        )}
      </S.Toolbar>
      <Typography.Text type="secondary">
        {options.decor === undefined
          ? 'This map uses its original decorations. Choose elements to customize new previews.'
          : 'Checked elements are placed when you generate. Add individual pieces in the Terrain palette.'}
      </Typography.Text>
      <S.Toolbar>
        <Button disabled={loadingSource || saving} onClick={() => change({ seed: newSeed() })}>
          New seed
        </Button>
        <Button type="primary" loading={loadingSource} disabled={saving} onClick={() => startPreview()}>
          Generate preview
        </Button>
        <Button disabled={loadingSource || saving} onClick={() => startPreview(true)}>
          Start blank
        </Button>
        <Input
          aria-label="Procedural map name"
          placeholder="New map name"
          maxLength={100}
          style={{ width: 220 }}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <Button disabled={!preview || !name.trim() || loadingSource} loading={saving} onClick={() => void create()}>
          Create &amp; open map
        </Button>
      </S.Toolbar>
      {preview && preview.options !== options && (
        <Typography.Text type="secondary">
          Generate a new preview to apply changed settings. Create &amp; open map saves the current preview and its
          edits.
        </Typography.Text>
      )}
      {preview && (
        <>
          <Typography.Title level={4} style={{ margin: 0 }}>
            Edit preview
          </Typography.Title>
          {incompleteChoices && <Alert type="warning" showIcon message="Some token sources could not be loaded." />}
          <BattleMapDraftEditor
            key={preview.revision}
            draft={preview.draft}
            choices={choices}
            readOnly={saving}
            update={(draft) => {
              setPreview((current) => (current?.revision === preview.revision ? { ...current, draft } : current));
            }}
          />
        </>
      )}
    </S.Page>
  );
}
