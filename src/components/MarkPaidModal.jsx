import { useEffect, useState } from 'react';
import { Button, Group, Modal, Select, Stack, Text, TextInput, Textarea } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { invoiceApi } from '../lib/invoiceApi.js';
import { today } from '../lib/dates.js';
import { formatRupiah } from '../lib/format.js';
import { notifyError, notifySuccess } from '../lib/notify.js';

const METHODS = ['Transfer BCA', 'Transfer Mandiri', 'Cash', 'Lainnya'];

export default function MarkPaidModal({ invoice, opened, onClose, onDone }) {
  const [paidAt, setPaidAt] = useState(today());
  const [method, setMethod] = useState(null);
  const [ref, setRef] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (opened) {
      setPaidAt(today());
      setMethod(null);
      setRef('');
      setNote('');
    }
  }, [opened]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!paidAt) return;
    setSaving(true);
    try {
      const updated = await invoiceApi.pay(invoice.id, {
        paidAt, paymentMethod: method || '', paymentRef: ref, paymentNote: note,
      });
      notifySuccess(`${updated.number} ditandai lunas`);
      onDone(updated);
    } catch (err) {
      notifyError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal opened={opened} onClose={onClose} title="Tandai lunas" centered>
      {invoice && (
        <form onSubmit={handleSubmit}>
          <Stack gap="sm">
            <Text size="sm">
              {invoice.number} · {invoice.client?.name} · <b>{formatRupiah(invoice.total)}</b>
            </Text>
            <DatePickerInput
              label="Tanggal bayar"
              value={paidAt}
              onChange={setPaidAt}
              maxDate={today()}
              valueFormat="D MMMM YYYY"
              required
            />
            <Select label="Metode" placeholder="Pilih metode" data={METHODS} value={method} onChange={setMethod} clearable />
            <TextInput label="Referensi" placeholder="No. transaksi / berita transfer" value={ref} onChange={(e) => setRef(e.currentTarget.value)} />
            <Textarea label="Catatan" autosize minRows={2} value={note} onChange={(e) => setNote(e.currentTarget.value)} />
            <Group justify="flex-end" mt="sm">
              <Button variant="default" onClick={onClose}>Batal</Button>
              <Button type="submit" color="green" loading={saving} disabled={!paidAt}>Tandai lunas</Button>
            </Group>
          </Stack>
        </form>
      )}
    </Modal>
  );
}
