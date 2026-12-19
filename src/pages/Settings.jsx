import { useCallback, useEffect, useState } from 'react';
import {
  Button, Code, Group, NumberInput, Paper, SimpleGrid, Stack, Text, TextInput, Textarea, Title,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { api } from '../api.js';
import { PageError, PageLoader } from '../components/PageState.jsx';
import { notifyError, notifySuccess } from '../lib/notify.js';

const EMPTY = {
  senderName: '', senderAddress: '', senderPhone: '', senderEmail: '',
  bankName: '', bankAccountNumber: '', bankAccountName: '',
  dueDays: 7, invoicePrefix: 'INV', defaultItemDescription: '',
  waTemplateInvoice: '', waTemplateReminder: '',
};

const WA_PLACEHOLDERS = '{client} {nomor} {periode} {nominal} {jatuhTempo} {bank} {rekening} {atasNama} {pengirim}';

function Section({ title, description, children }) {
  return (
    <Paper withBorder p="md" radius="md">
      <Title order={4}>{title}</Title>
      {description && <Text size="sm" c="dimmed" mb="sm">{description}</Text>}
      <Stack gap="sm" mt={description ? 0 : 'sm'}>{children}</Stack>
    </Paper>
  );
}

export default function Settings() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const form = useForm({
    initialValues: EMPTY,
    validate: {
      invoicePrefix: (v) => (!v.trim() || v.includes('/') ? 'Wajib diisi, tanpa "/"' : null),
      dueDays: (v) => (Number.isInteger(v) && v >= 0 && v <= 365 ? null : 'Isi 0–365 hari'),
    },
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get('/api/settings');
      const values = { ...EMPTY, ...data, dueDays: Number(data.dueDays) };
      form.setValues(values);
      form.resetDirty(values);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSubmit(values) {
    setSaving(true);
    try {
      const saved = await api.put('/api/settings', { ...values, dueDays: String(values.dueDays) });
      const next = { ...EMPTY, ...saved, dueDays: Number(saved.dueDays) };
      form.setValues(next);
      form.resetDirty(next);
      notifySuccess('Pengaturan disimpan');
    } catch (err) {
      notifyError(err);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <PageLoader />;
  if (error) return <PageError error={error} onRetry={load} />;

  const { senderName, bankAccountName } = form.values;
  const nameMismatch = senderName.trim() && bankAccountName.trim()
    && senderName.trim().toLowerCase() !== bankAccountName.trim().toLowerCase();

  return (
    <form onSubmit={form.onSubmit(handleSubmit)}>
      <Stack maw={860}>
        <Group justify="space-between">
          <Title order={2}>Settings</Title>
          <Button type="submit" loading={saving} disabled={!form.isDirty()}>Simpan</Button>
        </Group>

        <Section title="Pengirim" description="Ditampilkan di kepala invoice.">
          <TextInput label="Nama lengkap" {...form.getInputProps('senderName')} />
          <Textarea label="Alamat" autosize minRows={2} {...form.getInputProps('senderAddress')} />
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <TextInput label="Telepon" {...form.getInputProps('senderPhone')} />
            <TextInput label="Email" {...form.getInputProps('senderEmail')} />
          </SimpleGrid>
        </Section>

        <Section title="Rekening" description="Rekening tujuan transfer yang dicetak di invoice.">
          <SimpleGrid cols={{ base: 1, sm: 3 }}>
            <TextInput label="Bank" placeholder="BCA" {...form.getInputProps('bankName')} />
            <TextInput label="Nomor rekening" {...form.getInputProps('bankAccountNumber')} />
            <TextInput
              label="Atas nama"
              {...form.getInputProps('bankAccountName')}
              error={nameMismatch ? 'Sebaiknya sama dengan nama pengirim' : null}
            />
          </SimpleGrid>
        </Section>

        <Section title="Invoice">
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <NumberInput
              label="Jatuh tempo (hari setelah tanggal invoice)"
              min={0}
              max={365}
              allowDecimal={false}
              {...form.getInputProps('dueDays')}
            />
            <TextInput label="Prefix nomor invoice" {...form.getInputProps('invoicePrefix')} />
          </SimpleGrid>
          <TextInput
            label="Deskripsi item default"
            description={<>Gunakan <Code>{'{periodLabel}'}</Code> untuk nama bulan, mis. &quot;Desember 2026&quot;.</>}
            {...form.getInputProps('defaultItemDescription')}
          />
        </Section>

        <Section title="Template WhatsApp" description={`Placeholder: ${WA_PLACEHOLDERS}`}>
          <Textarea label="Kirim invoice" autosize minRows={6} {...form.getInputProps('waTemplateInvoice')} />
          <Textarea label="Pengingat pembayaran" autosize minRows={6} {...form.getInputProps('waTemplateReminder')} />
        </Section>
      </Stack>
    </form>
  );
}
