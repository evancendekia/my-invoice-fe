// "Buat manual": one invoice for any client + period (also past months). Items prefilled from the generate preview.
import { useEffect, useState } from 'react';
import { Alert, Group, Modal, Select, Stack } from '@mantine/core';
import { MonthPickerInput } from '@mantine/dates';
import { api } from '../api.js';
import { invoiceApi } from '../lib/invoiceApi.js';
import { currentPeriod, dateToPeriod, periodToDate } from '../lib/dates.js';
import { notifyError, notifySuccess } from '../lib/notify.js';
import ItemsEditor from './ItemsEditor.jsx';

const BLANK_ITEMS = [{ description: '', qty: 1, unitPrice: 0 }];

export default function ManualInvoiceModal({ opened, onClose, onCreated }) {
  const [clients, setClients] = useState([]);
  const [clientId, setClientId] = useState(null);
  const [period, setPeriod] = useState(currentPeriod());
  const [items, setItems] = useState(BLANK_ITEMS);
  const [existing, setExisting] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!opened) return;
    setClientId(null);
    setPeriod(currentPeriod());
    setItems(BLANK_ITEMS);
    setExisting(null);
    api.get('/api/clients').then(setClients).catch(notifyError);
  }, [opened]);

  // Prefill items (default description + monthly rate) and detect duplicates via the preview endpoint.
  useEffect(() => {
    if (!opened || !clientId || !period) return undefined;
    let cancelled = false;
    invoiceApi.preview(period).then((rows) => {
      if (cancelled) return;
      const row = rows.find((r) => String(r.client.id) === clientId);
      if (!row) return;
      setItems(row.items.map(({ description, qty, unitPrice }) => ({ description, qty, unitPrice })));
      setExisting(row.reason?.startsWith('Sudah ada') ? row.reason : null);
    }).catch(notifyError);
    return () => { cancelled = true; };
  }, [opened, clientId, period]);

  async function handleSave(rows) {
    if (!clientId) {
      notifyError(new Error('Pilih client terlebih dahulu'));
      return;
    }
    setSaving(true);
    try {
      const invoice = await invoiceApi.create({ clientId: Number(clientId), period, items: rows });
      notifySuccess(`Invoice ${invoice.number} dibuat`);
      onCreated(invoice);
    } catch (err) {
      notifyError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal opened={opened} onClose={onClose} title="Buat invoice manual" size="xl">
      <Stack>
        <Group grow align="flex-start">
          <Select
            label="Client"
            placeholder="Pilih client"
            data={clients.map((c) => ({ value: String(c.id), label: `${c.code} · ${c.name}${c.isActive ? '' : ' (nonaktif)'}` }))}
            value={clientId}
            onChange={setClientId}
            searchable
          />
          <MonthPickerInput
            label="Periode"
            value={periodToDate(period)}
            onChange={(v) => v && setPeriod(dateToPeriod(v))}
            valueFormat="MMMM YYYY"
          />
        </Group>
        {existing && <Alert color="red">Invoice periode ini {existing.toLowerCase()}.</Alert>}
        <ItemsEditor
          items={items}
          saveLabel="Buat invoice"
          alwaysEnableSave
          saving={saving}
          onSave={handleSave}
        />
      </Stack>
    </Modal>
  );
}
