export function formatCurrency(
  amount: number,
  currency = 'USD',
  locale = 'es',
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
  }).format(amount)
}

export function formatDate(
  value: string | Date,
  locale = 'es',
): string {
  return new Intl.DateTimeFormat(locale).format(new Date(value))
}
