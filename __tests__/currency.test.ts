import { centsToDollars, dollarsToCents, formatCurrency } from '@/lib/currency';

describe('currency utils', () => {
  it('converts dollars to cents and back', () => {
    expect(dollarsToCents(10)).toBe(1000);
    expect(centsToDollars(1234)).toBeCloseTo(12.34);
  });

  it('formats currency', () => {
    expect(formatCurrency(2500)).toContain('$25.00');
  });
});
