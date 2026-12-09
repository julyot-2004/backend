// backend/src/utils/hash.js
import crypto from 'crypto'

/**
 * Convertit toute valeur en type sûr pour le hachage (évite BigInt, gère les undefined)
 */
function safeValue(value) {
  if (value === null || value === undefined) return null
  if (value instanceof Date) {
    if (isNaN(value.getTime())) return null
    return value.toISOString()
  }
  if (typeof value === 'bigint') return value.toString()
  if (typeof value === 'number') return value // on garde le number tel quel
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') return value
  return value
}

/**
 * Convertit toute date (Date ou String) en format ISO strict (UTC)
 */
function safeISO(value) {
  if (!value) return null
  if (value instanceof Date) {
    if (isNaN(value.getTime())) return null
    return value.toISOString()
  }
  if (typeof value === 'string') {
    const d = new Date(value)
    if (isNaN(d.getTime())) return null
    return d.toISOString()
  }
  if (typeof value === 'number') {
    const d = new Date(value)
    if (isNaN(d.getTime())) return null
    return d.toISOString()
  }
  return null
}

/**
 * Normalise un objet pour garantir un hash déterministe (clés triées).
 */
export function normalizeObject(obj) {
  if (obj === null || obj === undefined) return null
  if (typeof obj !== 'object') return safeValue(obj)
  if (obj instanceof Date) {
    if (isNaN(obj.getTime())) return null
    return obj.toISOString()
  }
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

export function sha256(data) {
  const str = typeof data === 'string' ? data : JSON.stringify(data)
  return crypto.createHash('sha256').update(str, 'utf8').digest('hex')
}

export function hashObject(obj) {
  const normalized = normalizeObject(obj)
  return sha256(JSON.stringify(normalized))
}

/**
 * Construit le payload canonique (uniquement les champs définis à la création)
 */
export function buildAttestationPayload(attestation) {
  const student = attestation.student || {}

  return {
    // ── Identifiants ──
    attestationNumber: safeValue(attestation.attestationNumber),
    verificationCode: safeValue(attestation.verificationCode),

    // ── Étudiant ──
    studentId: safeValue(attestation.studentId),
    studentMatricule: safeValue(student.matricule),
    studentFirstName: safeValue(student.firstName),
    studentLastName: safeValue(student.lastName),
    studentDateOfBirth: safeISO(student.dateOfBirth),
    studentPlaceOfBirth: safeValue(student.placeOfBirth),

    // ── Informations académiques ──
    academicYear: safeValue(attestation.academicYear),
    formation: safeValue(attestation.formation),
    level: safeValue(attestation.level),
    diploma: safeValue(attestation.diploma),
    domaine: safeValue(attestation.domaine),
    mention: safeValue(attestation.mention),
    mention1: safeValue(attestation.mention1),
    parcours: safeValue(attestation.parcours),
    establishment: safeValue(attestation.establishment),

    // ── Signataires ──
    directorName: safeValue(attestation.directorName),
    presidentName: safeValue(attestation.presidentName),

    // ── Dates ──
    issueDate: safeISO(attestation.issueDate),
  }
}