import { z } from 'zod'

export const createRoleSchema = z.object({
  name: z.string().min(2).max(50),
  label: z.string().min(2).max(80),
  description: z.string().max(200).optional(),
  permissions: z.array(z.string()).optional(),
})

export const updateRoleSchema = z.object({
  label: z.string().min(2).max(80).optional(),
  description: z.string().max(200).optional(),
  permissions: z.array(z.string()).optional(),
})