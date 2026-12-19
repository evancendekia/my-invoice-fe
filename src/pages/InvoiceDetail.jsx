import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Anchor, Button, Grid, Group, Paper, SimpleGrid, Stack, Text, Timeline, Title,
} from '@mantine/core';
import {
  IconArrowLeft, IconBan, IconCash, IconCheck, IconFilePlus, IconPrinter, IconRotate, IconSend, IconX,
} from '@tabler/icons-react';
import { api } from '../api.js';
import { invoiceApi } from '../lib/invoiceApi.js';
import { periodLabel } from '../lib/dates.js';
import { formatDate, formatDateTime, formatRupiah } from '../lib/format.js';
import { allowedActions } from '../lib/status.js';
import { SUCCESS_MESSAGE, confirmCopy } from '../lib/invoiceActions.js';
import { notifyError, notifySuccess } from '../lib/notify.js';
import StatusBadge from '../components/StatusBadge.jsx';
import ItemsEditor from '../components/ItemsEditor.jsx';
import MarkPaidModal from '../components/MarkPaidModal.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import WhatsAppButton from '../components/WhatsAppButton.jsx';
import { PageError, PageLoader } from '../components/PageState.jsx';

function Field({ label, children }) {
  return (
    <div>
      <Text size="xs" c="dimmed">{label}</Text>
      <Text size="sm" fw={500}>{children || '-'}</Text>
    </div>
  );
}

function InvoiceTimeline({ invoice }) {
  const cancelled = invoice.status === 'CANCELLED';
  const items = [
    { key: 'created', title: 'Dibuat', icon: <IconFilePlus size={12} />, done: true, when: formatDateTime(invoice.createdAt) },
    { key: 'sent', title: 'Terkirim', icon: <IconSend size={12} />, done: Boolean(invoice.sentAt), when: invoice.sentAt ? formatDateTime(invoice.sentAt) : 'Belum dikirim' },
    cancelled
      ? { key: 'cancelled', title: 'Dibatalkan', icon: <IconX size={12} />, done: true, when: formatDateTime(invoice.updatedAt), color: 'gray' }
      : { key: 'paid', title: 'Dibayar', icon: <IconCheck size={12} />, done: Boolean(invoice.paidAt), when: invoice.paidAt ? formatDate(invoice.paidAt) : 'Belum dibayar', color: 'green' },
  ];
  const active = items.reduce((last, item, index) => (item.done ? index : last), 0);
  return (
    <Timeline active={active} bulletSize={22} lineWidth={2}>
      {items.map((item) => (
        <Timeline.Item key={item.key} title={item.title} bullet={item.icon} color={item.done ? item.color : undefined}>
          <Text size="xs" c="dimmed">{item.when}</Text>
        </Timeline.Item>
      ))}
    </Timeline>
  );
}

export default function InvoiceDetail() {
  const { id } = useParams();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [savingItems, setSavingItems] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const [busy, setBusy] = useState(false);
  const [settings, setSettings] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setInvoice(await invoiceApi.get(id));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  // Prefetched so the WhatsApp link can open synchronously on click.
  useEffect(() => {
    api.get('/api/settings').then(setSettings).catch(() => {});
  }, []);

  async function runAction(action) {
    setBusy(true);
    try {
      const updated = await invoiceApi[action](invoice.id);
      setInvoice(updated);
      setConfirmAction(null);
      notifySuccess(`${updated.number} ${SUCCESS_MESSAGE[action]}`);
    } catch (err) {
      notifyError(err);
    } finally {
      setBusy(false);
    }
  }

  async function saveItems(items) {
    setSavingItems(true);
    try {
      const updated = await invoiceApi.updateItems(invoice.id, items);
      setInvoice(updated);
      notifySuccess('Item disimpan');
    } catch (err) {
      notifyError(err);
    } finally {
      setSavingItems(false);
    }
  }

  if (loading && !invoice) return <PageLoader />;
  if (error) return <PageError error={error} onRetry={load} />;
  if (!invoice) return null;

  const allowed = allowedActions(invoice);
  const copy = confirmCopy(confirmAction, invoice);
  const { client } = invoice;

  return (
    <Stack>
      <Anchor component={Link} to="/invoices" size="sm">
        <Group gap={4}><IconArrowLeft size={14} /> Kembali ke daftar</Group>
      </Anchor>

      <Group justify="space-between" align="flex-start">
        <Stack gap={4}>
          <Group gap="sm">
            <Title order={2}>{invoice.number}</Title>
            <StatusBadge status={invoice.displayStatus} size="lg" />
          </Group>
          <Text c="dimmed" size="sm">{client.name} · {periodLabel(invoice.period)}</Text>
        </Stack>
        <Group gap="xs">
          <Button
            variant="default"
            leftSection={<IconPrinter size={16} />}
            component="a"
            href={`/invoices/${invoice.id}/print`}
            target="_blank"
          >
            Print / PDF
          </Button>
          {invoice.status !== 'CANCELLED' && (
            <WhatsAppButton
              invoice={invoice}
              settings={settings}
              kinds={invoice.status === 'UNPAID' ? ['invoice', 'reminder'] : ['invoice']}
              onUpdated={setInvoice}
            />
          )}
          {allowed.send && (
            <Button variant="light" leftSection={<IconSend size={16} />} loading={busy} onClick={() => runAction('send')}>
              Tandai terkirim
            </Button>
          )}
          {allowed.pay && (
            <Button color="green" leftSection={<IconCash size={16} />} onClick={() => setPayOpen(true)}>Tandai lunas</Button>
          )}
          {allowed.unpay && (
            <Button variant="default" leftSection={<IconRotate size={16} />} onClick={() => setConfirmAction('unpay')}>
              Batalkan pelunasan
            </Button>
          )}
          {allowed.cancel && (
            <Button variant="subtle" color="red" leftSection={<IconBan size={16} />} onClick={() => setConfirmAction('cancel')}>
              Batalkan invoice
            </Button>
          )}
        </Group>
      </Group>

      <Grid>
        <Grid.Col span={{ base: 12, md: 8 }}>
          <Paper withBorder p="md" radius="md">
            <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="md">
              <Field label="Client">{client.name}</Field>
              <Field label="Ditagihkan kepada">{client.billTo}</Field>
              <Field label="WhatsApp">{client.phone}</Field>
              <Field label="Tanggal invoice">{formatDate(invoice.issueDate)}</Field>
              <Field label="Jatuh tempo">{formatDate(invoice.dueDate)}</Field>
              <Field label="Total"><Text span fw={700} inherit>{formatRupiah(invoice.total)}</Text></Field>
              {invoice.status === 'PAID' && (
                <>
                  <Field label="Tanggal bayar">{formatDate(invoice.paidAt)}</Field>
                  <Field label="Metode">{invoice.paymentMethod}</Field>
                  <Field label="Referensi">{invoice.paymentRef}</Field>
                  {invoice.paymentNote && <Field label="Catatan">{invoice.paymentNote}</Field>}
                </>
              )}
            </SimpleGrid>
          </Paper>
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 4 }}>
          <Paper withBorder p="md" radius="md" h="100%">
            <InvoiceTimeline invoice={invoice} />
          </Paper>
        </Grid.Col>
      </Grid>

      <Paper withBorder p="md" radius="md">
        <Title order={4} mb="sm">Item</Title>
        <ItemsEditor
          items={invoice.items}
          total={invoice.total}
          readOnly={!allowed.editItems}
          warning={invoice.sentAt ? 'Invoice sudah dikirim ke klien. Perubahan item tidak otomatis terkirim ulang.' : null}
          saving={savingItems}
          onSave={saveItems}
        />
      </Paper>

      <MarkPaidModal
        invoice={invoice}
        opened={payOpen}
        onClose={() => setPayOpen(false)}
        onDone={(updated) => { setPayOpen(false); setInvoice(updated); }}
      />
      <ConfirmModal
        opened={Boolean(confirmAction)}
        title={copy?.title}
        message={copy?.message}
        confirmLabel={copy?.confirmLabel}
        loading={busy}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => runAction(confirmAction)}
      />
    </Stack>
  );
}
