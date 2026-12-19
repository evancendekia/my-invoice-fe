// Waits for the backend (Railway cold start) before rendering the app.
// Polls GET /api/health every 3s for up to ~60s; then shows the "server sedang mati" page.
import { useCallback, useEffect, useState } from 'react';
import { Button, Center, Loader, Stack, Text, Title } from '@mantine/core';
import { IconPlugConnectedX } from '@tabler/icons-react';
import { apiUrl } from '../api.js';

const RETRY_MS = 3000;
const MAX_WAIT_MS = 60000;
const REQUEST_TIMEOUT_MS = 5000;

async function checkHealth() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(apiUrl('/api/health'), { signal: controller.signal });
    if (!res.ok) return false;
    const data = await res.json();
    return data.ok === true && data.db === true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export default function ServerStatusGate({ children }) {
  const [state, setState] = useState('connecting'); // connecting | up | down
  const [attempt, setAttempt] = useState(0); // bump to restart polling

  useEffect(() => {
    let cancelled = false;
    let timer;
    const startedAt = Date.now();

    async function poll() {
      const ok = await checkHealth();
      if (cancelled) return;
      if (ok) {
        setState('up');
      } else if (Date.now() - startedAt + RETRY_MS > MAX_WAIT_MS) {
        setState('down');
      } else {
        timer = setTimeout(poll, RETRY_MS);
      }
    }

    setState('connecting');
    poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  if (state === 'up') return children;

  return (
    <Center h="100vh" p="md">
      {state === 'connecting' ? (
        <Stack align="center" gap="sm">
          <Loader color="brand" />
          <Text c="navy.8">Menghubungkan ke server…</Text>
          <Text size="sm" c="dimmed" ta="center">
            Jika server baru dinyalakan, ini bisa memakan waktu hingga satu menit.
          </Text>
        </Stack>
      ) : (
        <Stack align="center" gap="md" maw={420}>
          <IconPlugConnectedX size={48} color="#023047" />
          <Title order={3} ta="center">Server tidak dapat dihubungi</Title>
          <Text ta="center">
            Server sedang mati. Nyalakan service backend di Railway, lalu coba lagi.
          </Text>
          <Button onClick={retry}>Coba lagi</Button>
        </Stack>
      )}
    </Center>
  );
}
