import { useCallback, useEffect, useRef, useState } from 'react';

import { type BattleMap, BattleMapsApi, type BattleMapState } from '@app/api/battle-maps.api';
import { apiErrorMessage } from '@app/utils/api-error';

function readDraft(key: string): { version: number; state: BattleMapState } | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function remember(key: string, map: BattleMap, state: BattleMapState) {
  try {
    if (map.state === state) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify({ version: map.version, state }));
  } catch {
    // Saving to the API still works if browser storage is unavailable.
  }
}

export function useBattleMapDraft(initial: BattleMap) {
  const key = `picho.battle-map.${initial.id}`;
  const [recovered] = useState(() => readDraft(key));
  const [map, setMap] = useState(initial);
  const [draft, setDraft] = useState(recovered?.state ?? initial.state);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [conflict, setConflict] = useState(Boolean(recovered && recovered.version !== initial.version));
  const mapRef = useRef(map);
  const draftRef = useRef(draft);
  const conflictRef = useRef(conflict);
  const inFlight = useRef<Promise<void> | null>(null);
  const locked = useRef(false);

  const save = useCallback(
    async function flush(): Promise<void> {
      if (inFlight.current) {
        await inFlight.current;
        return flush();
      }
      if (conflictRef.current) throw new Error('This map changed elsewhere. Reload before saving.');
      const state = draftRef.current;
      if (state === mapRef.current.state) return;
      setSaving(true);
      const operation = BattleMapsApi.save(mapRef.current, state).then((result) => {
        const next = { ...result, state };
        mapRef.current = next;
        setMap(next);
        setError('');
        remember(key, next, draftRef.current);
      });
      inFlight.current = operation;
      try {
        await operation;
      } catch (err) {
        if ((err as { response?: { status?: number } }).response?.status === 409) {
          conflictRef.current = true;
          setConflict(true);
        }
        throw err;
      } finally {
        inFlight.current = null;
        setSaving(false);
      }
    },
    [key],
  );

  useEffect(() => {
    if (conflict) return;
    const timer = window.setTimeout(() => void save().catch((e) => setError(apiErrorMessage(e))), 650);
    return () => window.clearTimeout(timer);
  }, [draft, save, conflict]);

  function update(state: BattleMapState) {
    if (locked.current) return;
    draftRef.current = state;
    setDraft(state);
    if (!conflictRef.current) remember(key, mapRef.current, state);
  }

  async function reload() {
    if (locked.current || inFlight.current) return;
    if (conflictRef.current && !window.confirm('Discard the local draft and load the server version?')) return;
    locked.current = true;
    try {
      const next = await BattleMapsApi.get(mapRef.current.id);
      if (
        !conflictRef.current &&
        next.version !== mapRef.current.version &&
        draftRef.current !== mapRef.current.state
      ) {
        if (!window.confirm('Discard the local draft and load the server version?')) return;
      } else if (next.version === mapRef.current.version && !conflictRef.current) {
        next.state = mapRef.current.state;
        mapRef.current = next;
        setMap(next);
        return;
      }
      mapRef.current = next;
      draftRef.current = next.state;
      conflictRef.current = false;
      setMap(next);
      setDraft(next.state);
      setConflict(false);
      setError('');
      remember(key, next, next.state);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      locked.current = false;
    }
  }

  async function send() {
    if (locked.current) return;
    locked.current = true;
    setSending(true);
    setError('');
    try {
      await save();
      const current = mapRef.current;
      const published = await BattleMapsApi.send(current);
      // A concurrent edit on another device can exist even though this version was sent.
      const next = {
        ...current,
        channelId: published.channelId,
        messageId: published.messageId,
        publishedVersion: published.publishedVersion,
      };
      mapRef.current = next;
      setMap(next);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      locked.current = false;
      setSending(false);
    }
  }

  return { map, draft, update, save, reload, send, saving, sending, conflict, error, setError };
}
