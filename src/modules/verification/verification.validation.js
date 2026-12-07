import { z } from 'zod'

export const verifySchema = z.object({
  attestationNumber: z.string().optional(),
  verificationCode: z.string().optional(),
  method: z.enum(['QR_CODE', 'ATTESTATION_NUMBER', 'VERIFICATION_CODE', 'DIRECT_LINK']).optional(),
}).refine((d) => d.attestationNumber || d.verificationCode, {
  message: 'Numéro ou code requis',
})