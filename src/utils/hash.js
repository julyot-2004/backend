import crypto from 'crypto'

/**
 * Normalise un objet pour garantir un hash déterministe.
 * - Trie les clés alphabétiquement
 * - Supprime les valeurs undefined
 * - Applique récursivement sur les objets imbriqués
 */
export function normalizeObject(obj) {
  if (obj === null || typeof obj !== 'object') return obj
  if (obj instanceof Date) return obj.toISOString()
  if (Array.isArray(obj)) return obj.map(normalizeObject)

  const keys = Object.keys(obj).sort()
  const normalized = {}
  for (const key of keys) {
    if (obj[key] !== undefined) {
      normalized[key] = normalizeObject(obj[key])
    }
  }
  return normalized
}

/**
 * Calcule le hash SHA-256 d'une chaîne ou d'un objet.
 */
export function sha256(data) {
  const str = typeof data === 'string' ? data : JSON.stringify(data)
  return crypto.createHash('sha256').update(str, 'utf8').digest('hex')
}

/**
 * Calcule le hash déterministe d'un objet (avec normalisation).
 */
export function hashObject(obj) {
  const normalized = normalizeObject(obj)
  return sha256(JSON.stringify(normalized))
}

/**
 * ═══════════════════════════════════════════════════════════════
 *  PAYLOAD CANONIQUE D'UNE ATTESTATION
 * ═══════════════════════════════════════════════════════════════
 *  ⚠️  TOUT champ affiché sur le PDF ou utilisé pour la
 *      vérification DOIT figurer dans cette liste.
 *
 *  Utilisé à la fois par :
 *    - crypto.service.js  → signData()
 *    - crypto.service.js  → verifySignature()
 *
 *  Ainsi, la signature et la vérification utilisent
 *  EXACTEMENT les mêmes données.
 */
export function buildAttestationPayload(attestation) {
  const student = attestation.student || {}

  return {
    // ── Identifiants ──
    attestationNumber: attestation.attestationNumber ?? null,
    verificationCode: attestation.verificationCode ?? null,

    // ── Étudiant ──
    studentId: attestation.studentId ?? null,
    studentMatricule: student.matricule ?? null,
    studentFirstName: student.firstName ?? null,
    studentLastName: student.lastName ?? null,
    studentDateOfBirth: student.dateOfBirth
      ? new Date(student.dateOfBirth).toISOString()
      : null,
    studentPlaceOfBirth: student.placeOfBirth ?? null,

    // ── Informations académiques ──
    academicYear: attestation.academicYear ?? null,
    formation: attestation.formation ?? null,
    level: attestation.level ?? null,
    diploma: attestation.diploma ?? null,
    domaine: attestation.domaine ?? null,
    mention: attestation.mention ?? null,
    mention1: attestation.mention1 ?? null,
    parcours: attestation.parcours ?? null,
    establishment: attestation.establishment ?? null,

    // ── Signataires ──
    directorName: attestation.directorName ?? null,
    presidentName: attestation.presidentName ?? null,

    // ── Dates ──
    issueDate: attestation.issueDate
      ? new Date(attestation.issueDate).toISOString()
      : null,
  }
}