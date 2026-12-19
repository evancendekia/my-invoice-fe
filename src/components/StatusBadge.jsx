import { Badge } from '@mantine/core';
import { statusColor } from '../theme.js';
import { STATUS_LABEL } from '../lib/status.js';

// Sun yellow is never used as text on white (§10): UNPAID gets dark sun text on a light sun background.
export default function StatusBadge({ status, ...props }) {
  return (
    <Badge
      variant="light"
      color={statusColor[status] || 'gray'}
      c={status === 'UNPAID' ? 'sun.9' : undefined}
      {...props}
    >
      {STATUS_LABEL[status] || status}
    </Badge>
  );
}
