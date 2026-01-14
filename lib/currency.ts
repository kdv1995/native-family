export function dollarsToCents(amount: number) {
  return Math.round(amount * 100);
}

export function centsToDollars(amountCents: number) {
  return amountCents / 100;
}

export function formatCurrency(amountCents: number, currency: string = 'USD') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(centsToDollars(amountCents));
}
