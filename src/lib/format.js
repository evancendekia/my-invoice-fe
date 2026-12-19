// Display formatting (id-ID).
const numberFormat = new Intl.NumberFormat('id-ID');

/** 350000 → `Rp350.000`. */
export function formatRupiah(amount) {
  return `Rp${numberFormat.format(Number(amount) || 0)}`;
}

const dateFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});
const shortDateFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
});
const dateTimeFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta',
});

/** `2026-12-08` → `8 Desember 2026` (date-only, no timezone shift). */
export function formatDate(dateString) {
  if (!dateString) return '-';
  return dateFormat.format(new Date(`${dateString}T00:00:00Z`));
}

/** `2026-12-08` → `8 Des 2026`. */
export function formatDateShort(dateString) {
  if (!dateString) return '-';
  return shortDateFormat.format(new Date(`${dateString}T00:00:00Z`));
}

/** ISO timestamp → `1 Des 2026, 10.12` in Asia/Jakarta. */
export function formatDateTime(iso) {
  if (!iso) return '-';
  return dateTimeFormat.format(new Date(iso));
}
