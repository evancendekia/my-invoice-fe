import { Button, Group, Modal, Text } from '@mantine/core';

export default function ConfirmModal({
  opened, title, message, confirmLabel = 'Ya', confirmColor = 'red', loading, onConfirm, onClose,
}) {
  return (
    <Modal opened={opened} onClose={onClose} title={title} centered>
      <Text size="sm">{message}</Text>
      <Group justify="flex-end" mt="lg">
        <Button variant="default" onClick={onClose}>Batal</Button>
        <Button color={confirmColor} loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
      </Group>
    </Modal>
  );
}
