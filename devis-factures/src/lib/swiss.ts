// Utilitaires suisses : IBAN, références QR/SCOR, pays.
import {
  calculateQRReferenceChecksum,
  calculateSCORReferenceChecksum,
  formatIBAN,
  isIBANValid,
  isQRIBAN,
} from "swissqrbill/utils";

export { formatIBAN, isQRIBAN };

export function normalizeIBAN(iban: string) {
  return iban.replace(/\s+/g, "").toUpperCase();
}

/** IBAN suisse ou liechtensteinois valide (seuls acceptés pour une QR-facture). */
export function isSwissIBAN(iban: string) {
  const v = normalizeIBAN(iban);
  return /^(CH|LI)\d{7}[A-Z0-9]{12}$/.test(v) && isIBANValid(v);
}

/**
 * Référence de paiement pour une facture :
 * - QR-IBAN → référence QR (QRR, 27 chiffres) obligatoire ;
 * - IBAN classique → référence créancier ISO 11649 (SCOR, "RF…").
 */
export function makeReference(iban: string, year: number, seq: number) {
  if (isQRIBAN(normalizeIBAN(iban))) {
    const base = `${year}${String(seq).padStart(6, "0")}`.padStart(26, "0");
    return base + calculateQRReferenceChecksum(base);
  }
  const base = `${year}${String(seq).padStart(4, "0")}`;
  return `RF${calculateSCORReferenceChecksum(base)}${base}`;
}

export const COUNTRIES = [
  { value: "CH", label: "Suisse" },
  { value: "LI", label: "Liechtenstein" },
  { value: "FR", label: "France" },
  { value: "DE", label: "Allemagne" },
  { value: "IT", label: "Italie" },
  { value: "AT", label: "Autriche" },
] as const;

/** Taux de TVA suisses (depuis 2024). */
export const VAT_RATES = [
  { value: "8.1", label: "8.1 % (normal)" },
  { value: "2.6", label: "2.6 % (réduit)" },
  { value: "3.8", label: "3.8 % (hébergement)" },
  { value: "0", label: "0 % (exonéré)" },
] as const;
