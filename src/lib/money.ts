/** An amount in cents. Sums stay apart per currency, because adding dollars to euros gives a number that means nothing. */
export type Sum = { amount: number; currency: string };

export function sumByCurrency(items: Sum[]): Sum[] {
  const totals = new Map<string, number>();
  for (const item of items) totals.set(item.currency, (totals.get(item.currency) ?? 0) + item.amount);
  return [...totals].map(([currency, amount]) => ({ amount, currency })).sort((a, b) => b.amount - a.amount);
}
