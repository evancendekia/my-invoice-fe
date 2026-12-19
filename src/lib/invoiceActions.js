// Shared copy for invoice actions (list menu + detail buttons).

export const SUCCESS_MESSAGE = {
  send: 'ditandai terkirim',
  unpay: 'pelunasan dibatalkan',
  cancel: 'dibatalkan',
};

export function confirmCopy(action, invoice) {
  if (!invoice) return null;
  if (action === 'cancel') {
    return {
      title: 'Batalkan invoice?',
      message: `${invoice.number} akan dibatalkan. Invoice yang dibatalkan tidak bisa diaktifkan lagi dan nomornya tidak dipakai ulang.`,
      confirmLabel: 'Batalkan invoice',
    };
  }
  if (action === 'unpay') {
    return {
      title: 'Batalkan pelunasan?',
      message: `${invoice.number} akan kembali menjadi belum dibayar dan data pembayaran dihapus.`,
      confirmLabel: 'Batalkan pelunasan',
    };
  }
  return null;
}
