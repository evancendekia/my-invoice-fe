import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ActionIcon, Anchor, Button, Group, Menu, Paper, SegmentedControl, Select, Stack, Table, Text, Title,
} from '@mantine/core';
import { MonthPickerInput } from '@mantine/dates';
import {
  IconBan, IconCash, IconDots, IconEye, IconPlus, IconPrinter, IconRotate, IconSend, IconSparkles,
} from '@tabler/icons-react';
import { api } from '../api.js';
import { invoiceApi } from '../lib/invoiceApi.js';
import { dateToPeriod, periodLabel, periodToDate } from '../lib/dates.js';
import { formatDateShort, formatRupiah } from '../lib/format.js';
import { allowedActions } from '../lib/status.js';
import { notifyError, notifySuccess } from '../lib/notify.js';
import StatusBadge from '../components/StatusBadge.jsx';
import { PageError, PageLoader } from '../components/PageState.jsx';
import GenerateModal from '../components/GenerateModal.jsx';
import ManualInvoiceModal from '../components/ManualInvoiceModal.jsx';
import MarkPaidModal from '../components/MarkPaidModal.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';

const STATUS_OPTIONS = [
  { value: '', label: 'Semua' },
  { value: 'UNPAID', label: 'Unpaid' },
  { value: 'OVERDUE', label: 'Overdue' },
  { value: 'PAID', label: 'Paid' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

function SentLabel({ invoice }) {
  if (invoice.status === 'CANCELLED') return null;
  return (
    <Text size="xs" c={invoice.sentAt ? 'brand.8' : 'dimmed'}>
      {invoice.sentAt ? 'Terkirim' : 'Belum dikirim'}
    </Text>
  );
}

function RowMenu({ invoice, onAction }) {
  const allowed = allowedActions(invoice);
  return (
    <Menu position="bottom-end" withinPortal>
      <Menu.Target>
        <ActionIcon variant="subtle" aria-label="Aksi"><IconDots size={18} /></ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item leftSection={<IconEye size={16} />} component={Link} to={`/invoices/${invoice.id}`}>Buka</Menu.Item>
        <Menu.Item
          leftSection={<IconPrinter size={16} />}
          component="a"
          href={`/invoices/${invoice.id}/print`}
          target="_blank"
        >
          Print / PDF
        </Menu.Item>
        {allowed.send && <Menu.Item leftSection={<IconSend size={16} />} onClick={() => onAction('send', invoice)}>Tandai terkirim</Menu.Item>}
        {allowed.pay && <Menu.Item leftSection={<IconCash size={16} />} onClick={() => onAction('pay', invoice)}>Tandai lunas</Menu.Item>}
        {allowed.unpay && <Menu.Item leftSection={<IconRotate size={16} />} onClick={() => onAction('unpay', invoice)}>Batalkan pelunasan</Menu.Item>}
        {allowed.cancel && (
          <>
            <Menu.Divider />
            <Menu.Item color="red" leftSection={<IconBan size={16} />} onClick={() => onAction('cancel', invoice)}>Batalkan invoice</Menu.Item>
          </>
        )}
      </Menu.Dropdown>
    </Menu>
  );
}

export default function Invoices() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const period = params.get('period') || '';
  const clientId = params.get('clientId') || '';
  const status = params.get('status') || '';

  const [invoices, setInvoices] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [payTarget, setPayTarget] = useState(null);
  const [confirm, setConfirm] = useState(null); // { action, invoice }
  const [busy, setBusy] = useState(false);

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace: true });
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setInvoices(await invoiceApi.list({ period, clientId, status }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [period, clientId, status]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    api.get('/api/clients').then(setClients).catch(() => {});
  }, []);

  async function runSimple(action, invoice) {
    setBusy(true);
    try {
      const updated = await invoiceApi[action](invoice.id);
      const messages = {
        send: 'ditandai terkirim', unpay: 'pelunasan dibatalkan', cancel: 'dibatalkan',
      };
      notifySuccess(`${updated.number} ${messages[action]}`);
      setConfirm(null);
      load();
    } catch (err) {
      notifyError(err);
    } finally {
      setBusy(false);
    }
  }

  function handleAction(action, invoice) {
    if (action === 'pay') setPayTarget(invoice);
    else if (action === 'send') runSimple('send', invoice);
    else setConfirm({ action, invoice });
  }

  const confirmCopy = confirm && {
    cancel: {
      title: 'Batalkan invoice?',
      message: `${confirm.invoice.number} akan dibatalkan. Invoice yang dibatalkan tidak bisa diaktifkan lagi dan nomornya tidak dipakai ulang.`,
      confirmLabel: 'Batalkan invoice',
    },
    unpay: {
      title: 'Batalkan pelunasan?',
      message: `${confirm.invoice.number} akan kembali menjadi belum dibayar dan data pembayaran dihapus.`,
      confirmLabel: 'Batalkan pelunasan',
    },
  }[confirm.action];

  return (
    <Stack>
      <Group justify="space-between">
        <Title order={2}>Invoices</Title>
        <Group gap="xs">
          <Button variant="default" leftSection={<IconPlus size={16} />} onClick={() => setManualOpen(true)}>Buat manual</Button>
          <Button leftSection={<IconSparkles size={16} />} onClick={() => setGenerateOpen(true)}>Generate</Button>
        </Group>
      </Group>

      <Group align="flex-end" gap="sm" wrap="wrap">
        <MonthPickerInput
          label="Periode"
          placeholder="Semua periode"
          value={periodToDate(period)}
          onChange={(v) => setFilter('period', dateToPeriod(v))}
          valueFormat="MMMM YYYY"
          clearable
          w={200}
        />
        <Select
          label="Client"
          placeholder="Semua client"
          data={clients.map((c) => ({ value: String(c.id), label: `${c.code} · ${c.name}` }))}
          value={clientId || null}
          onChange={(v) => setFilter('clientId', v)}
          clearable
          w={220}
        />
        <SegmentedControl data={STATUS_OPTIONS} value={status} onChange={(v) => setFilter('status', v)} />
      </Group>

      {loading && <PageLoader />}
      {error && <PageError error={error} onRetry={load} />}
      {!loading && !error && (
        <Paper withBorder radius="md">
          <Table.ScrollContainer minWidth={820}>
            <Table highlightOnHover verticalSpacing="sm">
              <Table.Thead bg="#8ECAE6">
                <Table.Tr>
                  <Table.Th>Nomor</Table.Th>
                  <Table.Th>Client</Table.Th>
                  <Table.Th>Periode</Table.Th>
                  <Table.Th ta="right">Total</Table.Th>
                  <Table.Th>Jatuh tempo</Table.Th>
                  <Table.Th>Status</Table.Th>
                  <Table.Th />
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {invoices.length === 0 && (
                  <Table.Tr>
                    <Table.Td colSpan={7}><Text c="dimmed" ta="center" py="md">Tidak ada invoice</Text></Table.Td>
                  </Table.Tr>
                )}
                {invoices.map((inv) => (
                  <Table.Tr key={inv.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/invoices/${inv.id}`)}>
                    <Table.Td>
                      <Anchor component={Link} to={`/invoices/${inv.id}`} fw={600} size="sm" onClick={(e) => e.stopPropagation()}>
                        {inv.number}
                      </Anchor>
                    </Table.Td>
                    <Table.Td>{inv.client.name}</Table.Td>
                    <Table.Td>{periodLabel(inv.period)}</Table.Td>
                    <Table.Td ta="right">{formatRupiah(inv.total)}</Table.Td>
                    <Table.Td>{formatDateShort(inv.dueDate)}</Table.Td>
                    <Table.Td>
                      <Stack gap={2} align="flex-start">
                        <StatusBadge status={inv.displayStatus} />
                        <SentLabel invoice={inv} />
                      </Stack>
                    </Table.Td>
                    <Table.Td ta="right" onClick={(e) => e.stopPropagation()}>
                      <RowMenu invoice={inv} onAction={handleAction} />
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Paper>
      )}

      <GenerateModal
        opened={generateOpen}
        initialPeriod={period || undefined}
        onClose={() => setGenerateOpen(false)}
        onDone={() => { setGenerateOpen(false); load(); }}
      />
      <ManualInvoiceModal
        opened={manualOpen}
        onClose={() => setManualOpen(false)}
        onCreated={(inv) => { setManualOpen(false); navigate(`/invoices/${inv.id}`); }}
      />
      <MarkPaidModal
        invoice={payTarget}
        opened={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        onDone={() => { setPayTarget(null); load(); }}
      />
      <ConfirmModal
        opened={Boolean(confirm)}
        title={confirmCopy?.title}
        message={confirmCopy?.message}
        confirmLabel={confirmCopy?.confirmLabel}
        loading={busy}
        onClose={() => setConfirm(null)}
        onConfirm={() => runSimple(confirm.action, confirm.invoice)}
      />
    </Stack>
  );
}
