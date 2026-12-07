// backend/src/modules/attestations/attestation.validation.js
import { z } from 'zod'

export const createAttestationSchema = z.object({
  studentId: z.string().min(1),
  templateId: z.string().optional(),
  academicYear: z.string().min(1),
  formation: z.string().optional(),
  level: z.string().optional(),
  diploma: z.string().optional(),
  domaine: z.string().optional(),
  mention: z.string().optional(),
  mention1: z.string().optional(),
  parcours: z.string().optional(),
  establishment: z.string().optional(),
  directorName: z.string().optional(),
  presidentName: z.string().optional(),
  issueDate: z.string().optional(),
})

export const updateAttestationSchema = createAttestationSchema.partial()

export const revokeSchema = z.object({
  reason: z.string().min(3, 'Motif requis').max(400),
})