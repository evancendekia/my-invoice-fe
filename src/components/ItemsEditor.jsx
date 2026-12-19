// Editable invoice items with live total. Used on InvoiceDetail (save → PUT items) and for manual create.
import { useEffect, useMemo, useState } from 'react';
import {
  ActionIcon, Alert, Button, Group, NumberInput, Stack, Table, Text, TextInput,
} from '@mantine/core';
import { IconAlertTriangle, IconPlus, IconTrash } from '@tabler/icons-react';
import { formatRupiah } from '../lib/format.js';

let nextKey = 1;
const toRow = (item) => ({
  key: nextKey++,
  description: item.description ?? '',
  qty: item.qty ?? 1,
  unitPrice: item.unitPrice ?? 0,
});
const amountOf = (row) => (Number(row.qty) || 0) * (Number(row.unitPrice) || 0);
const isValidRow = (row) => row.description.trim() !== ''
  && Number.isInteger(row.qty) && row.qty >= 1
  && Number.isInteger(row.unitPrice) && row.unitPrice >= 0;
const sameItems = (rows, items) => rows.length === items.length && rows.every((r, i) => (
  r.description === items[i].description && r.qty === items[i].qty && r.unitPrice === items[i].unitPrice
));

function ReadOnlyItems({ items, total }) {
  return (
    <Table verticalSpacing="xs">
      <Table.Thead bg="#8ECAE6">
        <Table.Tr>
          <Table.Th>Deskripsi</Table.Th>
          <Table.Th ta="right">Qty</Table.Th>
          <Table.Th ta="right">Harga</Table.Th>
          <Table.Th ta="right">Jumlah</Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {items.map((item) => (
          <Table.Tr key={item.id ?? item.description}>
            <Table.Td>{item.description}</Table.Td>
            <Table.Td ta="right">{item.qty}</Table.Td>
            <Table.Td ta="right">{formatRupiah(item.unitPrice)}</Table.Td>
            <Table.Td ta="right">{formatRupiah(item.amount)}</Table.Td>
          </Table.Tr>
        ))}
        <Table.Tr>
          <Table.Td colSpan={3} ta="right" fw={700}>Total</Table.Td>
          <Table.Td ta="right" fw={700}>{formatRupiah(total)}</Table.Td>
        </Table.Tr>
      </Table.Tbody>
    </Table>
  );
}

export default function ItemsEditor({
  items, readOnly = false, total, warning, saving = false, saveLabel = 'Simpan item', alwaysEnableSave = false, onSave,
}) {
  const [rows, setRows] = useState(() => items.map(toRow));

  useEffect(() => {
    setRows(items.map(toRow));
  }, [items]);

  const liveTotal = useMemo(() => rows.reduce((sum, r) => sum + amountOf(r), 0), [rows]);
  const valid = rows.length > 0 && rows.every(isValidRow);
  const dirty = !sameItems(rows, items);

  if (readOnly) return <ReadOnlyItems items={items} total={total ?? liveTotal} />;

  const update = (key, field, value) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, [field]: value } : r)));
  const remove = (key) => setRows((rs) => rs.filter((r) => r.key !== key));
  const add = () => setRows((rs) => [...rs, toRow({ description: '', qty: 1, unitPrice: 0 })]);

  return (
    <Stack gap="sm">
      {warning && (
        <Alert color="brand" variant="light" icon={<IconAlertTriangle size={18} />}>{warning}</Alert>
      )}
      <Table.ScrollContainer minWidth={640}>
        <Table verticalSpacing={6}>
          <Table.Thead bg="#8ECAE6">
            <Table.Tr>
              <Table.Th>Deskripsi</Table.Th>
              <Table.Th w={90}>Qty</Table.Th>
              <Table.Th w={170}>Harga</Table.Th>
              <Table.Th w={140} ta="right">Jumlah</Table.Th>
              <Table.Th w={44} />
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rows.map((row) => (
              <Table.Tr key={row.key}>
                <Table.Td>
                  <TextInput
                    aria-label="Deskripsi"
                    value={row.description}
                    onChange={(e) => update(row.key, 'description', e.currentTarget.value)}
                    error={row.description.trim() === ''}
                  />
                </Table.Td>
                <Table.Td>
                  <NumberInput
                    aria-label="Qty"
                    value={row.qty}
                    onChange={(v) => update(row.key, 'qty', typeof v === 'number' ? v : 0)}
                    min={1}
                    allowDecimal={false}
                    allowNegative={false}
                  />
                </Table.Td>
                <Table.Td>
                  <NumberInput
                    aria-label="Harga"
                    value={row.unitPrice}
                    onChange={(v) => update(row.key, 'unitPrice', typeof v === 'number' ? v : 0)}
                    prefix="Rp"
                    thousandSeparator="."
                    decimalSeparator=","
                    allowDecimal={false}
                    allowNegative={false}
                  />
                </Table.Td>
                <Table.Td ta="right">{formatRupiah(amountOf(row))}</Table.Td>
                <Table.Td>
                  <ActionIcon
                    variant="subtle"
                    color="red"
                    aria-label="Hapus item"
                    disabled={rows.length === 1}
                    onClick={() => remove(row.key)}
                  >
                    <IconTrash size={16} />
                  </ActionIcon>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
      <Group justify="space-between">
        <Button variant="subtle" leftSection={<IconPlus size={16} />} onClick={add}>Tambah item</Button>
        <Group>
          <Text fw={700}>Total {formatRupiah(liveTotal)}</Text>
          <Button
            onClick={() => onSave(rows.map(({ description, qty, unitPrice }) => ({ description: description.trim(), qty, unitPrice })))}
            loading={saving}
            disabled={!valid || (!dirty && !alwaysEnableSave)}
          >
            {saveLabel}
          </Button>
        </Group>
      </Group>
    </Stack>
  );
}
