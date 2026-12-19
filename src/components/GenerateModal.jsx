import { useEffect, useState } from 'react';
import { Alert, Button, Group, Loader, Modal, Stack, Table, Text } from '@mantine/core';
import { MonthPickerInput } from '@mantine/dates';
import { IconCheck, IconMinus } from '@tabler/icons-react';
import { invoiceApi } from '../lib/invoiceApi.js';
import { currentPeriod, dateToPeriod, periodLabel, periodToDate } from '../lib/dates.js';
import { formatDateShort, formatRupiah } from '../lib/format.js';
import { notifyError, notifySuccess } from '../lib/notify.js';

export default function GenerateModal({ opened, onClose, onDone, initialPeriod }) {
  const [period, setPeriod] = useState(initialPeriod || currentPeriod());
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (opened) setPeriod(initialPeriod || currentPeriod());
  }, [opened, initialPeriod]);

  useEffect(() => {
    if (!opened || !period) return undefined;
    let cancelled = false;
    setLoading(true);
    setError(null);
    invoiceApi.preview(period)
      .then((data) => { if (!cancelled) setRows(data); })
      .catch((err) => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [opened, period]);

  const toCreate = rows.filter((r) => r.willCreate);

  async function handleGenerate() {
    setSaving(true);
    try {
      const created = await invoiceApi.generate(period);
      notifySuccess(`${created.length} invoice ${periodLabel(period)} dibuat`);
      onDone(created, period);
    } catch (err) {
      notifyError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal opened={opened} onClose={onClose} title="Generate invoice bulanan" size="lg">
      <Stack>
        <MonthPickerInput
          label="Periode"
          value={periodToDate(period)}
          onChange={(v) => v && setPeriod(dateToPeriod(v))}
          valueFormat="MMMM YYYY"
          maw={240}
        />
        {loading && <Loader size="sm" />}
        {error && <Alert color="red">{error}</Alert>}
        {!loading && !error && (
          <Table verticalSpacing="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Client</Table.Th>
                <Table.Th>Tanggal</Table.Th>
                <Table.Th>Jatuh tempo</Table.Th>
                <Table.Th ta="right">Total</Table.Th>
                <Table.Th>Keterangan</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {rows.map((row) => (
                <Table.Tr key={row.client.id} c={row.willCreate ? undefined : 'dimmed'}>
                  <Table.Td>{row.client.code} · {row.client.name}</Table.Td>
                  <Table.Td>{formatDateShort(row.issueDate)}</Table.Td>
                  <Table.Td>{formatDateShort(row.dueDate)}</Table.Td>
                  <Table.Td ta="right">{formatRupiah(row.total)}</Table.Td>
                  <Table.Td>
                    <Group gap={4} wrap="nowrap">
                      {row.willCreate
                        ? <><IconCheck size={14} color="green" /> <Text size="sm">Akan dibuat</Text></>
                        : <><IconMinus size={14} /> <Text size="sm">{row.reason}</Text></>}
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>Batal</Button>
          <Button onClick={handleGenerate} loading={saving} disabled={loading || toCreate.length === 0}>
            {toCreate.length ? `Buat ${toCreate.length} invoice` : 'Tidak ada yang dibuat'}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
