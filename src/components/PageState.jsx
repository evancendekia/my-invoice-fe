// Shared loading / error placeholders for pages.
import { Alert, Button, Center, Loader } from '@mantine/core';
import { IconAlertCircle } from '@tabler/icons-react';

export function PageLoader() {
  return (
    <Center py="xl">
      <Loader />
    </Center>
  );
}

export function PageError({ error, onRetry }) {
  return (
    <Alert color="red" icon={<IconAlertCircle />} title="Gagal memuat data">
      {error}
      {onRetry && (
        <Button size="xs" variant="light" color="red" ml="md" onClick={onRetry}>
          Coba lagi
        </Button>
      )}
    </Alert>
  );
}
