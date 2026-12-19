import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Alert, Box, Button, Group, Paper, SimpleGrid, Stack, Table, Text, Title,
} from '@mantine/core';
import { IconAlertTriangle, IconCalendarPlus, IconCash, IconClock, IconReceipt } from '@tabler/icons-react';
import { api } from '../api.js';
import { daysSince, periodLabel } from '../lib/dates.js';
import { formatDateShort, formatRupiah } from '../lib/format.js';
import { PageError, PageLoader } from '../components/PageState.jsx';
import GenerateModal from '../components/GenerateModal.jsx';
import WhatsAppButton from '../components/WhatsAppButton.jsx';

function MetricCard({ label, value, hint, icon, accent }) {
  return (
    <Paper withBorder p="md" radius="md" style={{ borderLeft: accent ? `4px solid ${accent}` : undefined }}>
      <Group justify="space-between" align="flex-start" wrap="nowrap">
        <div>
          <Text size="sm" c="dimmed">{label}</Text>
          <Text fz={26} fw={700} lh={1.3}>{value}</Text>
          {hint && <Text size="sm" c="dimmed">{hint}</Text>}
        </div>
        <Box c="navy.4">{icon}</Box>
      </Group>
    </Paper>
  );
}

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [generateOpen, setGenerateOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setSummary(await api.get('/api/dashboard/summary'));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Prefetched so the WhatsApp link can open synchronously on click.
  useEffect(() => {
    api.get('/api/settings').then(setSettings).catch(() => {});
  }, []);

  if (loading && !summary) return <PageLoader />;
  if (error) return <PageError error={error} onRetry={load} />;
  if (!summary) return null;

  const label = periodLabel(summary.currentPeriod);

  return (
    <Stack>
      <Title order={2}>Dashboard</Title>

      {!summary.currentPeriodGenerated && (
        <Alert color="brand" variant="light" icon={<IconCalendarPlus size={20} />}>
          <Group justify="space-between">
            <Text fw={500}>Invoice {label} belum dibuat</Text>
            <Button size="xs" onClick={() => setGenerateOpen(true)}>Generate</Button>
          </Group>
        </Alert>
      )}

      <SimpleGrid cols={{ base: 1, sm: 3 }}>
        <MetricCard
          label="Outstanding"
          value={formatRupiah(summary.outstandingTotal)}
          hint={`${summary.outstandingCount} invoice belum dibayar`}
          icon={<IconReceipt size={28} />}
          accent="#FB8500"
        />
        <MetricCard
          label="Dibayar bulan ini"
          value={formatRupiah(summary.paidThisMonthTotal)}
          hint={label}
          icon={<IconCash size={28} />}
        />
        <MetricCard
          label="Overdue"
          value={summary.overdue.length}
          hint={summary.overdue.length ? 'invoice lewat jatuh tempo' : 'Tidak ada yang terlambat'}
          icon={<IconClock size={28} />}
        />
      </SimpleGrid>

      <Paper withBorder radius="md" p="md">
        <Group gap="xs" mb="sm">
          <IconAlertTriangle size={18} color="#e03131" />
          <Title order={4}>Overdue</Title>
        </Group>
        {summary.overdue.length === 0 ? (
          <Text c="dimmed" size="sm">Semua invoice yang belum dibayar masih dalam jatuh tempo.</Text>
        ) : (
          <Table.ScrollContainer minWidth={720}>
            <Table verticalSpacing="sm">
              <Table.Thead bg="#8ECAE6">
                <Table.Tr>
                  <Table.Th>Nomor</Table.Th>
                  <Table.Th>Client</Table.Th>
                  <Table.Th>Jatuh tempo</Table.Th>
                  <Table.Th ta="right">Total</Table.Th>
                  <Table.Th />
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {summary.overdue.map((inv) => (
                  <Table.Tr key={inv.id}>
                    <Table.Td fw={600}>{inv.number}</Table.Td>
                    <Table.Td>{inv.client.name}</Table.Td>
                    <Table.Td>
                      {formatDateShort(inv.dueDate)}
                      <Text span size="xs" c="red.8" ml={6}>({daysSince(inv.dueDate)} hari)</Text>
                    </Table.Td>
                    <Table.Td ta="right">{formatRupiah(inv.total)}</Table.Td>
                    <Table.Td>
                      <Group gap="xs" justify="flex-end" wrap="nowrap">
                        <Button size="xs" variant="default" component={Link} to={`/invoices/${inv.id}`}>Buka</Button>
                        <WhatsAppButton
                          size="xs"
                          invoice={inv}
                          settings={settings}
                          kinds={['reminder']}
                          label="Kirim pengingat"
                          onUpdated={load}
                        />
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        )}
      </Paper>

      <GenerateModal
        opened={generateOpen}
        initialPeriod={summary.currentPeriod}
        onClose={() => setGenerateOpen(false)}
        onDone={() => { setGenerateOpen(false); load(); }}
      />
    </Stack>
  );
}
