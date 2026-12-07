import asyncHandler from '../../utils/asyncHandler.js'
import { ApiResponse } from '../../utils/ApiResponse.js'
import { verifyAttestation } from './verification.service.js'

// ═══════════════════════════════════════════════════════════════
// POST /verify — Body avec number OR code
// ═══════════════════════════════════════════════════════════════

export const verifyController = asyncHandler(async (req, res) => {
  const { attestationNumber, verificationCode, method } = req.body

  if (!attestationNumber && !verificationCode) {
    return res.status(400).json({
      success: false,
      message: "Numéro d'attestation ou code de vérification requis",
    })
  }

  const ipAddress = req.ip || req.connection.remoteAddress
  const userAgent = req.headers['user-agent']

  const result = await verifyAttestation({
    attestationNumber,
    verificationCode,
    method: method || 'ATTESTATION_NUMBER',
    ipAddress,
    userAgent,
  })

  res.json(new ApiResponse(200, result))
})

// ═══════════════════════════════════════════════════════════════
// GET /verify/:code — URL param (accepte numéro OR code)
// ═══════════════════════════════════════════════════════════════

export const verifyByCodeController = asyncHandler(async (req, res) => {
  const { code } = req.params

  if (!code) {
    return res.status(400).json({
      success: false,
      message: 'Code requis',
    })
  }

  const ipAddress = req.ip || req.connection.remoteAddress
  const userAgent = req.headers['user-agent']

  // Détecte si c'est un numéro d'attestation (ATT-...) ou un code (XXXX-XXXX)
  const isAttestationNumber = /^ATT-/i.test(code)

  const result = await verifyAttestation({
    attestationNumber: isAttestationNumber ? code.toUpperCase() : undefined,
    verificationCode: !isAttestationNumber ? code.toUpperCase() : undefined,
    method: isAttestationNumber ? 'ATTESTATION_NUMBER' : 'VERIFICATION_CODE',
    ipAddress,
    userAgent,
  })

  res.json(new ApiResponse(200, result))
})