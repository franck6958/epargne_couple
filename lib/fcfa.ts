// Devise : FCFA — montants entiers, aucune décimale.
const nf = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });

export function formatFcfa(amount: number): string {
  return `${nf.format(Math.round(amount))} FCFA`;
}
