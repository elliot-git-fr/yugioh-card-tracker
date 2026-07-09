const currencyFormatter = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 2,
});

export function formatCurrency(value: number) {
  return currencyFormatter.format(value);
}

const numberFormatter = new Intl.NumberFormat("fr-FR");

export function formatNumber(value: number) {
  return numberFormatter.format(value);
}
