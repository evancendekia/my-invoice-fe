// Allowed actions per status — mirror of PROJECT.md §6 (the backend enforces it).

export const STATUS_LABEL = {
  UNPAID: 'Unpaid',
  OVERDUE: 'Overdue',
  PAID: 'Paid',
  CANCELLED: 'Cancelled',
};

const ALLOWED = {
  editItems: ['UNPAID'],
  send: ['UNPAID'],
  pay: ['UNPAID'],
  unpay: ['PAID'],
  cancel: ['UNPAID'],
};

/** `status` is the stored status (UNPAID | PAID | CANCELLED); OVERDUE counts as UNPAID. */
export function canDo(status, action) {
  const stored = status === 'OVERDUE' ? 'UNPAID' : status;
  return (ALLOWED[action] || []).includes(stored);
}

/** Actions to show for an invoice. `send` is only offered while not yet sent. */
export function allowedActions(invoice) {
  return {
    editItems: canDo(invoice.status, 'editItems'),
    send: canDo(invoice.status, 'send') && !invoice.sentAt,
    pay: canDo(invoice.status, 'pay'),
    unpay: canDo(invoice.status, 'unpay'),
    cancel: canDo(invoice.status, 'cancel'),
  };
}
