import { formatISODate, isToday, startAndEndOfMonth } from '@/lib/date';

describe('date helpers', () => {
  it('returns start and end of month', () => {
    const { start, end } = startAndEndOfMonth(new Date('2024-05-15'));
    expect(start).toBe('2024-05-01');
    expect(end).toBe('2024-05-31');
  });

  it('detects today', () => {
    const today = formatISODate(new Date());
    expect(isToday(today)).toBe(true);
    expect(isToday('1999-01-01')).toBe(false);
  });
});
