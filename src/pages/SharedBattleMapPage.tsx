import { Alert, Spin, Typography } from 'antd';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import styled from 'styled-components';

import { BattleMapsApi } from '@app/api/battle-maps.api';

const View = styled.section`
  display: grid;
  gap: 12px;
  justify-items: start;

  img {
    display: block;
    max-width: 100%;
    max-height: 80vh;
    object-fit: contain;
    border: 1px solid var(--border-color);
    border-radius: 8px;
  }
`;

function SharedMap({ shareKey }: { shareKey: string }) {
  const [image, setImage] = useState('');
  const [status, setStatus] = useState<'loading' | 'live' | 'retry' | 'unavailable'>('loading');

  useEffect(() => {
    let objectUrl: string | undefined;
    let revision: string | undefined;
    let timer: number;
    const controller = new AbortController();
    async function refresh() {
      if (controller.signal.aborted) return;
      try {
        const result = await BattleMapsApi.shared(shareKey, revision, controller.signal);
        if (controller.signal.aborted) return;
        revision = result.revision ?? revision;
        if (result.image) {
          if (objectUrl) URL.revokeObjectURL(objectUrl);
          objectUrl = URL.createObjectURL(result.image);
          setImage(objectUrl);
        }
        setStatus('live');
      } catch (error) {
        if (controller.signal.aborted) return;
        const code = (error as { response?: { status?: number } }).response?.status;
        if (code === 404 || code === 400 || code === 401 || code === 403) {
          if (objectUrl) URL.revokeObjectURL(objectUrl);
          objectUrl = undefined;
          setImage('');
          setStatus('unavailable');
          return;
        }
        setStatus('retry');
      }
      timer = window.setTimeout(() => void refresh(), document.hidden ? 15000 : 5000);
    }
    void refresh();
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [shareKey]);

  return (
    <View>
      <Typography.Title level={2}>Battle Map</Typography.Title>
      {status === 'loading' && <Spin />}
      {status === 'live' && <Typography.Text type="secondary">Live · 5 ft per square</Typography.Text>}
      {status === 'retry' && <Alert type="warning" showIcon message="Connection interrupted. Reconnecting…" />}
      {status === 'unavailable' && <Alert type="info" showIcon message="This battle map is not being shared." />}
      {image && <img src={image} alt="Live battle map as seen by players" />}
    </View>
  );
}

export default function SharedBattleMapPage() {
  const { key } = useParams<'key'>();
  return key ? <SharedMap key={key} shareKey={key} /> : null;
}
