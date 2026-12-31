export const CATEGORIES = [
  'Books & Notes',
  'Electronics & Calculators',
  'Cycles',
  'Hostel Essentials',
  'Mattresses & Furniture',
];

export const CONDITIONS = ['Like New', 'Good', 'Used'];

export const HOSTELS = [
  'Tagore Hostel',
  'Patel Hostel',
  'Tilak Hostel',
  'Tandon Hostel',
  'Malviya Hostel',
  'KNGH',
  'IH',
];

export const LISTING_STATUSES = ['AVAILABLE', 'RESERVED', 'SOLD'];

export const MAX_IMAGES = 4;
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

export function getUserId(user) {
  return user?._id || user?.id || null;
}

export function formatINR(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatRelativeTime(dateInput) {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function formatTime(dateInput) {
  if (!dateInput) return '';
  return new Date(dateInput).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}
