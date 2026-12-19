// WhatsApp via prefilled wa.me links (PROJECT.md §9). No API.
import { periodLabel } from './dates.js';
import { formatDate, formatRupiah } from './format.js';

/** Digits only; `08…` → `628…`; `+62…` → `62…`. */
export function normalizePhone(phone) {
  const digits = String(phone ?? '').replace(/\D/g, '');
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return digits;
}

/** Replaces `{placeholder}` tokens; unknown tokens are left as-is. */
export function fillTemplate(template, data) {
  return String(template ?? '').replace(/\{(\w+)\}/g, (match, key) => (
    Object.prototype.hasOwnProperty.call(data, key) ? String(data[key] ?? '') : match
  ));
}

/** `https://wa.me/<phone>?text=…`; empty phone → `https://wa.me/?text=…` (pick contact in WhatsApp). */
export function buildWaLink(phone, text) {
  const normalized = normalizePhone(phone);
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

/** Placeholder values for an invoice. */
export function templateData(invoice, settings) {
  return {
    client: invoice.client.billTo || invoice.client.name,
    nomor: invoice.number,
    periode: periodLabel(invoice.period),
    nominal: formatRupiah(invoice.total),
    jatuhTempo: formatDate(invoice.dueDate),
    bank: settings.bankName,
    rekening: settings.bankAccountNumber,
    atasNama: settings.bankAccountName || settings.senderName,
    pengirim: settings.senderName,
  };
}

/** kind: 'invoice' | 'reminder'. */
export function invoiceWaLink(kind, invoice, settings) {
  const template = kind === 'reminder' ? settings.waTemplateReminder : settings.waTemplateInvoice;
  return buildWaLink(invoice.client.phone, fillTemplate(template, templateData(invoice, settings)));
}
