import { format, formatDistanceToNow } from 'date-fns';

export function formatShortDate(value) {
  if (!value) return '';
  return format(new Date(value), 'PP');
}

export function formatRelativeDate(value) {
  if (!value) return '';
  return formatDistanceToNow(new Date(value), { addSuffix: true });
}
