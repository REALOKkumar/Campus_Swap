const STATUS_STYLES = {
  AVAILABLE: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  RESERVED: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  SOLD: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  PENDING_PAYMENT: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  ESCROW_HELD: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  COMPLETED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  REFUNDED: 'bg-rose-50 text-rose-700 ring-rose-600/20',
};

const CONDITION_STYLES = {
  'Like New': 'bg-sky-50 text-sky-700 ring-sky-600/20',
  Good: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  Used: 'bg-slate-100 text-slate-700 ring-slate-500/20',
};

const STATUS_LABELS = {
  AVAILABLE: 'Available',
  RESERVED: 'Reserved',
  SOLD: 'Sold',
  PENDING_PAYMENT: 'Pending Payment',
  ESCROW_HELD: 'Escrow Held',
  COMPLETED: 'Completed',
  REFUNDED: 'Refunded',
};

export function StatusBadge({ status, className = '' }) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 ring-slate-500/20';
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${style} ${className}`}
    >
      {STATUS_LABELS[status] || status}
    </span>
  );
}

export function ConditionBadge({ condition, className = '' }) {
  const style = CONDITION_STYLES[condition] || 'bg-slate-100 text-slate-700 ring-slate-500/20';
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style} ${className}`}
    >
      {condition}
    </span>
  );
}
