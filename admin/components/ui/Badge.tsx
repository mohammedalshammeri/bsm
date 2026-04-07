export function Badge({ children, variant = 'default' }: {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'outline';
}) {
  const styles: Record<string, string> = {
    default: 'bg-gray-100 text-gray-700',
    success: 'bg-green-100 text-green-700',
    warning: 'bg-yellow-100 text-yellow-700',
    danger: 'bg-red-100 text-red-700',
    info: 'bg-blue-100 text-blue-700',
    outline: 'border border-gray-300 text-gray-600',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${styles[variant]}`}>
      {children}
    </span>
  );
}

export function orderStatusBadge(status: string) {
  const map: Record<string, { label: string; variant: any }> = {
    PENDING: { label: 'معلق', variant: 'warning' },
    ASSIGNED: { label: 'مخصص', variant: 'info' },
    ACCEPTED: { label: 'مقبول', variant: 'info' },
    ARRIVED_PICKUP: { label: 'وصل للاستلام', variant: 'info' },
    PICKED_UP: { label: 'تم الاستلام', variant: 'info' },
    IN_TRANSIT: { label: 'في الطريق', variant: 'info' },
    ARRIVED_DROPOFF: { label: 'وصل للتسليم', variant: 'info' },
    DELIVERED: { label: 'تم التسليم', variant: 'success' },
    FAILED_DELIVERY: { label: 'فشل التسليم', variant: 'danger' },
    RETURNED: { label: 'مرتجع', variant: 'warning' },
    CANCELLED: { label: 'ملغي', variant: 'danger' },
  };
  const cfg = map[status] ?? { label: status, variant: 'default' };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function driverStatusBadge(status: string) {
  const map: Record<string, { label: string; variant: any }> = {
    PENDING: { label: 'في الانتظار', variant: 'warning' },
    APPROVED: { label: 'مفعل', variant: 'success' },
    REJECTED: { label: 'مرفوض', variant: 'danger' },
    SUSPENDED: { label: 'موقوف', variant: 'danger' },
  };
  const cfg = map[status] ?? { label: status, variant: 'default' };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
