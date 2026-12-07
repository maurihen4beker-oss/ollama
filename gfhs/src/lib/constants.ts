export const CITIES = [
  "Cotonou",
  "Abomey-Calavi",
  "Porto-Novo",
  "Parakou",
  "Bohicon",
  "Ouidah",
  "Natitingou",
  "Lokossa",
  "Djougou",
  "Abomey",
] as const;

export const PAYOUT_METHODS = {
  mtn: "MTN MoMo",
  moov: "Moov Money",
  celtiis: "Celtiis Cash",
} as const;
export type PayoutMethod = keyof typeof PAYOUT_METHODS;

export const REQUEST_STATUS: Record<string, string> = {
  open: "En attente de devis",
  assigned: "Prestataire choisi",
  completed: "Terminée",
  cancelled: "Annulée",
};

export const PAYMENT_STATUS: Record<string, string> = {
  pending: "Paiement en attente",
  held: "Payé, en séquestre",
  released: "Versé au prestataire",
  refunded: "Remboursé",
  failed: "Échec",
};

export const VERIFICATION_STATUS: Record<string, string> = {
  none: "Non vérifié",
  pending: "Vérification en cours",
  verified: "Identité vérifiée",
  rejected: "Pièce refusée",
};

export function commissionRate() {
  const r = Number(process.env.GFHS_COMMISSION_RATE ?? "0.10");
  return Number.isFinite(r) && r >= 0 && r < 1 ? r : 0.1;
}

export const fcfa = (n: number | null | undefined) =>
  n == null ? "—" : `${new Intl.NumberFormat("fr-FR").format(n).replace(/ | /g, " ")} FCFA`;

/** Normalise un numéro béninois au format international +229XXXXXXXXXX (10 chiffres depuis 2024). */
export function normalizeBjPhone(input: string): string | null {
  let d = input.replace(/[^\d]/g, "");
  if (d.startsWith("00229")) d = d.slice(5);
  else if (d.startsWith("229") && d.length > 10) d = d.slice(3);
  if (d.length === 8) d = "01" + d; // anciens numéros à 8 chiffres
  return /^01\d{8}$/.test(d) ? `+229${d}` : null;
}
