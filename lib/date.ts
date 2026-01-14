import { addMonths, endOfMonth, format, isSameDay, startOfMonth } from 'date-fns';

export function formatISODate(date: Date) {
  return format(date, 'yyyy-MM-dd');
}

export function isToday(dateString?: string | null) {
  if (!dateString) return false;
  return isSameDay(new Date(dateString), new Date());
}

export function monthLabel(date: Date) {
  return format(date, 'MMMM yyyy');
}

export function startAndEndOfMonth(date: Date) {
  return { start: formatISODate(startOfMonth(date)), end: formatISODate(endOfMonth(date)) };
}

export function nextMonth(date: Date) {
  return addMonths(date, 1);
}

export function previousMonth(date: Date) {
  return addMonths(date, -1);
}
