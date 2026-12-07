import { customAlphabet } from 'nanoid'

const numbers = customAlphabet('0123456789', 6)
const alphanumeric = customAlphabet('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 8)

/**
 * Génère un numéro d'attestation: ATT-YYYY-XXXXXX
 */
export function generateAttestationNumber(year = new Date().getFullYear()) {
  return `ATT-${year}-${numbers()}`
}

/**
 * Génère un code de vérification: XXXX-XXXX
 */
export function generateVerificationCode() {
  const code = alphanumeric()
  return `${code.slice(0, 4)}-${code.slice(4, 8)}`
}

/**
 * Génère un matricule étudiant: ETU-YYYY-XXXX
 */
export function generateMatricule(year = new Date().getFullYear()) {
  return `ETU-${year}-${numbers().slice(0, 4)}`
}