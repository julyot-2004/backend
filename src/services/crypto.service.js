import crypto from 'crypto'
import fs from 'fs'
import { env } from '../config/env.js'
import { hashObject, buildAttestationPayload } from '../utils/hash.js'

let privateKey = null
let publicKey = null

export function loadKeys() {
  try {
    if (!privateKey) {
      const priv = fs.readFileSync(env.ed25519.privateKeyPath, 'utf8')
      privateKey = crypto.createPrivateKey({ key: priv, format: 'pem', type: 'pkcs8' })
    }
    if (!publicKey) {
      const pub = fs.readFileSync(env.ed25519.publicKeyPath, 'utf8')
      publicKey = crypto.createPublicKey({ key: pub, format: 'pem', type: 'spki' })
    }
    return true
  } catch (err) {
    console.error('❌ Erreur chargement clés Ed25519:', err.message)
    return false
  }
}

// ⚠️ NOUVEAU: Test pour vérifier si les clés privée et publique vont ensemble
export function checkKeysMatch() {
  if (!privateKey && !loadKeys()) return false
  try {
    const testMessage = "test-key-pairing"
    const sig = crypto.sign(null, Buffer.from(testMessage), privateKey)
    return crypto.verify(null, Buffer.from(testMessage), publicKey, sig)
  } catch (err) {
    console.error("Erreur de test des clés:", err)
    return false
  }
}

export function signData(attestation) {
  if (!privateKey && !loadKeys()) {
    throw new Error('Clé privée non disponible')
  }

  const payload = buildAttestationPayload(attestation)
  const hash = hashObject(payload)

  console.log(`[Crypto] 🔏 SIGNATURE - Attestation: ${attestation.attestationNumber}`)
  console.log(`[Crypto] 🔏 Hash généré (SIGN): ${hash}`)

  const signature = crypto.sign(null, Buffer.from(hash, 'utf8'), privateKey)

  return {
    hash,
    signature: signature.toString('base64'),
    algorithm: 'Ed25519',
    publicKeyId: env.ed25519.keyId,
  }
}

export function verifySignature(attestation, signatureBase64) {
  if (!publicKey && !loadKeys()) {
    throw new Error('Clé publique non disponible')
  }

  const payload = buildAttestationPayload(attestation)
  const hash = hashObject(payload)

  console.log(`[Crypto] 🔍 VERIFICATION - Attestation: ${attestation.attestationNumber}`)
  console.log(`[Crypto] 🔍 Hash recalculé (VERIFY): ${hash}`)
  console.log(`[Crypto] 🔍 Hash stocké en DB     : ${attestation.signature?.hash || 'AUCUN'}`)

  try {
    const signature = Buffer.from(signatureBase64, 'base64')
    const isValid = crypto.verify(null, Buffer.from(hash, 'utf8'), publicKey, signature)
    
    console.log(`[Crypto] ✅ Signature cryptographique valide ? ${isValid}`)
    return { valid: isValid, hash }
  } catch (err) {
    console.error(`[Crypto] ❌ Erreur crypto.verify:`, err.message)
    return { valid: false, hash, error: err.message }
  }
}

export default { loadKeys, signData, verifySignature, checkKeysMatch }