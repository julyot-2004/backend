import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().email('Email invalide'),
  password: z.string().min(6, 'Mot de passe requis (min 6 caractères)'),
})

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(6, 'Mot de passe requis'),
  newPassword: z.string().min(6, 'Nouveau mot de passe (min 6 caractères)'),
})