import { useCallback, useEffect, useState } from 'react';
import {
  Badge, Button, Group, Modal, NumberInput, Paper, Stack, Switch, Table, Text, TextInput, Textarea, Title,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { IconPencil, IconPlus } from '@tabler/icons-react';
import { api } from '../api.js';
import { PageError, PageLoader } from '../components/PageState.jsx';
import { formatRupiah } from '../lib/format.js';
import { notifyError, notifySuccess } from '../lib/notify.js';

const EMPTY_CLIENT = {
  code: '', name: '', billTo: '', address: '', phone: '', monthlyRate: 350000, isActive: true,
};

function ClientModal({ client, opened, onClose, onSaved }) {
  const [saving, setSaving] = useState(false);
  const form = useForm({
    initialValues: EMPTY_CLIENT,
    validate: {
      code: (v) => (/^[A-Za-z0-9]{2,10}$/.test(v.trim()) ? null : '2–10 huruf/angka tanpa spasi'),
      name: (v) => (v.trim() ? null : 'Nama wajib diisi'),
      monthlyRate: (v) => (Number.isInteger(v) && v >= 0 ? null : 'Isi tarif yang valid'),
    },
  });

  useEffect(() => {
    if (!opened) return;
    form.setValues(client ? {
      code: client.code,
      name: client.name,
      billTo: client.billTo || '',
      address: client.address || '',
      phone: client.phone || '',
      monthlyRate: client.monthlyRate,
      isActive: client.isActive,
    } : EMPTY_CLIENT);
    form.clearErrors();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened, client]);

  async function handleSubmit(values) {
    setSaving(true);
    try {
      const body = { ...values, code: values.code.trim().toUpperCase() };
      const saved = client
        ? await api.put(`/api/clients/${client.id}`, body)
        : await api.post('/api/clients', body);
      notifySuccess(client ? 'Client diperbarui' : 'Client ditambahkan');
      onSaved(saved);
    } catch (err) {
      notifyError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal opened={opened} onClose={onClose} title={client ? 'Edit client' : 'Tambah client'}>
      <form onSubmit={form.onSubmit(handleSubmit)}>
        <Stack gap="sm">
          <Group grow align="flex-start">
            <TextInput
              label="Kode"
              description="Dipakai di nomor invoice"
              {...form.getInputProps('code')}
              onChange={(e) => form.setFieldValue('code', e.currentTarget.value.toUpperCase())}
            />
            <NumberInput
              label="Tarif bulanan"
              prefix="Rp"
              thousandSeparator="."
              decimalSeparator=","
              allowDecimal={false}
              min={0}
              {...form.getInputProps('monthlyRate')}
            />
          </Group>
          <TextInput label="Nama" placeholder="Gym Kazoku" {...form.getInputProps('name')} />
          <TextInput label="Ditagihkan kepada" description="Nama pemilik / perusahaan di invoice" {...form.getInputProps('billTo')} />
          <Textarea label="Alamat" autosize minRows={2} {...form.getInputProps('address')} />
          <TextInput label="Nomor WhatsApp" placeholder="0812..." {...form.getInputProps('phone')} />
          <Switch
            label="Aktif (ikut dibuatkan invoice bulanan)"
            {...form.getInputProps('isActive', { type: 'checkbox' })}
          />
          <Group justify="flex-end" mt="sm">
            <Button variant="default" onClick={onClose}>Batal</Button>
            <Button type="submit" loading={saving}>Simpan</Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}

export default function Clients() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modal, setModal] = useState({ opened: false, client: null });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setClients(await api.get('/api/clients'));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const closeModal = () => setModal((m) => ({ ...m, opened: false }));

  function handleSaved() {
    closeModal();
    load();
  }

  return (
    <Stack>
      <Group justify="space-between">
        <Title order={2}>Clients</Title>
        <Button leftSection={<IconPlus size={16} />} onClick={() => setModal({ opened: true, client: null })}>
          Tambah client
        </Button>
      </Group>

      {loading && <PageLoader />}
      {error && <PageError error={error} onRetry={load} />}
      {!loading && !error && (
        <Paper withBorder radius="md">
          <Table.ScrollContainer minWidth={700}>
            <Table highlightOnHover verticalSpacing="sm">
              <Table.Thead bg="#8ECAE6">
                <Table.Tr>
                  <Table.Th>Kode</Table.Th>
                  <Table.Th>Nama</Table.Th>
                  <Table.Th>Ditagihkan kepada</Table.Th>
                  <Table.Th>WhatsApp</Table.Th>
                  <Table.Th ta="right">Tarif bulanan</Table.Th>
                  <Table.Th>Status</Table.Th>
                  <Table.Th />
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {clients.length === 0 && (
                  <Table.Tr>
                    <Table.Td colSpan={7}><Text c="dimmed" ta="center">Belum ada client</Text></Table.Td>
                  </Table.Tr>
                )}
                {clients.map((c) => (
                  <Table.Tr key={c.id} c={c.isActive ? undefined : 'dimmed'}>
                    <Table.Td fw={600}>{c.code}</Table.Td>
                    <Table.Td>{c.name}</Table.Td>
                    <Table.Td>{c.billTo || '-'}</Table.Td>
                    <Table.Td>{c.phone || '-'}</Table.Td>
                    <Table.Td ta="right">{formatRupiah(c.monthlyRate)}</Table.Td>
                    <Table.Td>
                      <Badge variant="light" color={c.isActive ? 'green' : 'gray'}>
                        {c.isActive ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                    </Table.Td>
                    <Table.Td ta="right">
                      <Button
                        size="xs"
                        variant="subtle"
                        leftSection={<IconPencil size={14} />}
                        onClick={() => setModal({ opened: true, client: c })}
                      >
                        Edit
                      </Button>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Paper>
      )}

      <ClientModal client={modal.client} opened={modal.opened} onClose={closeModal} onSaved={handleSaved} />
    </Stack>
  );
}
