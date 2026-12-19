// Opens a prefilled WhatsApp message; for an unsent invoice, then asks "Tandai sebagai terkirim?".
import { useState } from 'react';
import { Button, Menu } from '@mantine/core';
import { IconBrandWhatsapp, IconChevronDown } from '@tabler/icons-react';
import { invoiceWaLink } from '../lib/whatsapp.js';
import { invoiceApi } from '../lib/invoiceApi.js';
import { allowedActions } from '../lib/status.js';
import { notifyError, notifySuccess } from '../lib/notify.js';
import ConfirmModal from './ConfirmModal.jsx';

const KIND_LABEL = { invoice: 'Kirim invoice', reminder: 'Kirim pengingat' };

export default function WhatsAppButton({
  invoice, settings, kinds = ['invoice', 'reminder'], label = 'Kirim via WA', onUpdated, ...buttonProps
}) {
  const [promptOpen, setPromptOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // window.open must run synchronously in the click handler, or popup blockers interfere.
  function open(kind) {
    if (!settings) {
      notifyError(new Error('Pengaturan belum dimuat, coba lagi'));
      return;
    }
    if (!invoice.client.phone) {
      notifySuccess('Nomor WhatsApp client belum diisi — pilih kontak di WhatsApp.');
    }
    window.open(invoiceWaLink(kind, invoice, settings), '_blank', 'noopener');
    if (allowedActions(invoice).send) setPromptOpen(true);
  }

  async function markSent() {
    setSaving(true);
    try {
      const updated = await invoiceApi.send(invoice.id);
      notifySuccess(`${updated.number} ditandai terkirim`);
      setPromptOpen(false);
      onUpdated?.(updated);
    } catch (err) {
      notifyError(err);
    } finally {
      setSaving(false);
    }
  }

  const icon = <IconBrandWhatsapp size={16} />;
  const trigger = kinds.length === 1 ? (
    <Button color="green" variant="light" leftSection={icon} onClick={() => open(kinds[0])} {...buttonProps}>
      {label}
    </Button>
  ) : (
    <Menu position="bottom-end">
      <Menu.Target>
        <Button color="green" variant="light" leftSection={icon} rightSection={<IconChevronDown size={14} />} {...buttonProps}>
          {label}
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        {kinds.map((kind) => (
          <Menu.Item key={kind} onClick={() => open(kind)}>{KIND_LABEL[kind]}</Menu.Item>
        ))}
      </Menu.Dropdown>
    </Menu>
  );

  return (
    <>
      {trigger}
      <ConfirmModal
        opened={promptOpen}
        title="Tandai sebagai terkirim?"
        message={`Sudah mengirim ${invoice.number} ke ${invoice.client.name} lewat WhatsApp? Jangan lupa lampirkan PDF invoice.`}
        confirmLabel="Ya, tandai terkirim"
        confirmColor="brand"
        loading={saving}
        onClose={() => setPromptOpen(false)}
        onConfirm={markSent}
      />
    </>
  );
}
