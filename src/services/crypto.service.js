import crypto from 'crypto'
import fs from 'fs'
import { env } from '../config/env.js'
import { hashObject, buildAttestationPayload } from '../utils/hash.js'

// ═══════════════════════════════════════════════════════════════
// Clés Ed25519 (chargées depuis les fichiers .pem)
// ═══════════════════════════════════════════════════════════════
let privateKey = null
let publicKey = null

export function loadKeys() {
  try {
    if (!privateKey) {
      const priv = fs.readFileSync(env.ed25519.privateKeyPath, 'utf8')
      privateKey = crypto.createPrivateKey({
        key: priv,
        format: 'pem',
        type: 'pkcs8',
      })
    }

    if (!publicKey) {
      const pub = fs.readFileSync(env.ed25519.publicKeyPath, 'utf8')
      publicKey = crypto.createPublicKey({
        key: pub,
        format: 'pem',
        type: 'spki',
      })
    }

    return true
  } catch (err) {
    console.error('❌ Erreur chargement clés Ed25519:', err.message)
    return false
  }
}

// ═══════════════════════════════════════════════════════════════
// SIGN — Signer une attestation (objet complet avec student)
// ═══════════════════════════════════════════════════════════════
/**
 * @param {Object} attestation — L'objet attestation complet
 *                               (avec `student` inclus depuis Prisma)
 * @returns {{ hash: string, signature: string, algorithm: string, publicKeyId: string }}
 */
export function signData(attestation) {
  if (!privateKey && !loadKeys()) {
    throw new Error('Clé privée non disponible')
  }

  // 1. Construire le payload canonique avec TOUS les champs signés
  //    (mention, mention1, domaine, parcours, diploma, etc.)
  const payload = buildAttestationPayload(attestation)

  // 2. Calculer le hash SHA-256 déterministe (clés triées)
  const hash = hashObject(payload)

  // 3. Signer le hash avec Ed25519
  const signature = crypto.sign(null, Buffer.from(hash, 'utf8'), privateKey)

  return {
    hash,
    signature: signature.toString('base64'),
    algorithm: 'Ed25519',
    publicKeyId: env.ed25519.keyId,
  }
}

// ═══════════════════════════════════════════════════════════════
// VERIFY — Vérifier la signature d'une attestation
// ═══════════════════════════════════════════════════════════════
/**
 * @param {Object} attestation       — L'objet attestation complet (avec student)
 * @param {string} signatureBase64   — La signature stockée en DB
 * @returns {{ valid: boolean, hash: string, error?: string }}
 */
export function verifySignature(attestation, signatureBase64) {
  if (!publicKey && !loadKeys()) {
    throw new Error('Clé publique non disponible')
  }

  // Recalculer le hash à partir des données ACTUELLES
  // (mêmes champs que lors de la signature → comparaison fiable)
  const payload = buildAttestationPayload(attestation)
  const hash = hashObject(payload)

  try {
    const signature = Buffer.from(signatureBase64, 'base64')
    const isValid = crypto.verify(
      null,
      Buffer.from(hash, 'utf8'),
      publicKey,
      signature
    )
    return { valid: isValid, hash }
  } catch (err) {
    return { valid: false, hash, error: err.message }
  }
}

export default { loadKeys, signData, verifySignature }