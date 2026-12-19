import { notifications } from '@mantine/notifications';

export function notifySuccess(message) {
  notifications.show({ color: 'green', message });
}

export function notifyError(error) {
  notifications.show({ color: 'red', title: 'Gagal', message: error?.message || String(error) });
}
