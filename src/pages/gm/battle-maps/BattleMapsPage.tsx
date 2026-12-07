import { Alert, Button, Input, InputNumber, Select, Spin, Typography } from 'antd';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { type BattleMap, BattleMapsApi } from '@app/api/battle-maps.api';
import { listEncounters } from '@app/api/encounters.api';
import { ROUTES } from '@app/constants/routes';
import { apiErrorMessage } from '@app/utils/api-error';

import { BattleMapEditor, type TokenChoice } from './BattleMapEditor';
import * as S from './BattleMaps.styles';
import { loadTokenChoices } from './battle-map-token-choices';

export default function BattleMapsPage() {
  const [params, setParams] = useSearchParams();
  const [maps, setMaps] = useState<Omit<BattleMap, 'state'>[]>([]);
  const requested = Number(params.get('map'));
  const id = Number.isSafeInteger(requested) && requested > 0 ? requested : maps[0]?.id;
  const [loaded, setLoaded] = useState<BattleMap>();
  const [choices, setChoices] = useState<TokenChoice[]>([]);
  const [encounters, setEncounters] = useState<{ id: number; name: string }[]>([]);
  const [name, setName] = useState('');
  const [columns, setColumns] = useState(24);
  const [rows, setRows] = useState(18);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void BattleMapsApi.list()
      .then((available) => {
        if (active) {
          setMaps(available);
        }
      })
      .catch((err) => {
        if (active) setError(apiErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    void loadTokenChoices().then(({ choices, incomplete }) => {
      if (!active) return;
      setChoices(choices);
      if (incomplete) setError((current) => current || 'Some token sources could not be loaded.');
    });
    void listEncounters()
      .then((available) => {
        if (active) setEncounters(available);
      })
      .catch(() => {
        if (active) setError((current) => current || 'Combat encounters could not be loaded.');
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
      setParams({ map: String(map.id) });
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
            setParams({ map: String(value) });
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
        <Link to={ROUTES.GM_PROCEDURAL_BATTLE_MAPS}>Procedural</Link>
        {loaded?.id === id && loaded?.state.generation && (
          <Link to={`${ROUTES.GM_PROCEDURAL_BATTLE_MAPS}?from=${id}`}>Reuse generation settings</Link>
        )}
      </S.Toolbar>
      {loading || (id && loaded?.id !== id && !error) ? <Spin /> : null}
      {loaded && loaded.id === id && (
        <BattleMapEditor
          key={id}
          initial={loaded}
          choices={choices}
          encounters={encounters}
          refreshEncounters={() => {
            void listEncounters()
              .then(setEncounters)
              .catch((err) => setError(apiErrorMessage(err)));
          }}
        />
      )}
    </S.Page>
  );
}
