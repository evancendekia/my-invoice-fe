// Asia/Jakarta date helpers (PROJECT.md §6.2). Never use the browser's local zone for "today".
// Date-only values are `YYYY-MM-DD` strings; periods are `YYYY-MM`.
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import 'dayjs/locale/id';

dayjs.extend(utc);
dayjs.extend(timezone);

export const TZ = 'Asia/Jakarta';

const MONTHS_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

/** Today in Asia/Jakarta as `YYYY-MM-DD`. */
export function today() {
  return dayjs().tz(TZ).format('YYYY-MM-DD');
}

/** Current period in Asia/Jakarta as `YYYY-MM`. */
export function currentPeriod() {
  return today().slice(0, 7);
}

/** `2026-12` → `Desember 2026`. */
export function periodLabel(period) {
  if (!period) return '';
  const [year, month] = period.split('-');
  return `${MONTHS_ID[Number(month) - 1]} ${year}`;
}

/** `2026-12` → `2026-12-01` (value for Mantine MonthPickerInput). */
export function periodToDate(period) {
  return period ? `${period}-01` : null;
}

/** `2026-12-01` (MonthPickerInput value) → `2026-12`. */
export function dateToPeriod(dateString) {
  return dateString ? String(dateString).slice(0, 7) : null;
}

/** True if the date string is before today (Jakarta). */
export function isBeforeToday(dateString) {
  return Boolean(dateString) && dateString < today();
}

/** Whole days from `dateString` until today (Jakarta); positive when the date is in the past. */
export function daysSince(dateString) {
  if (!dateString) return 0;
  const ms = Date.parse(`${today()}T00:00:00Z`) - Date.parse(`${dateString}T00:00:00Z`);
  return Math.round(ms / 86400000);
}
