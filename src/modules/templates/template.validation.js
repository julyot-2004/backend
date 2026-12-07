import { z } from 'zod'

export const updateTemplateSchema = z.object({
  name: z.string().min(2).max(60).optional(),
  description: z.string().max(200).optional(),
  primaryColor: z.string().max(20).optional(),
  accentColor: z.string().max(20).optional(),
  secondaryColor: z.string().max(20).optional(),
})