// backend/src/modules/students/student.validation.js
import { z } from 'zod'


const LEVEL_ENUM = z.enum(['L3', 'M2'])

const PARCOURS_ENUM = z.enum(['GL', 'BD', 'IRS', 'SEIoT'])

const optionalString = (max) =>
  z
    .string()
    .max(max)
    .optional()
    .nullable()
    .or(z.literal(''))

export const createStudentSchema = z.object({
  // Champs obligatoires
  matricule: z.string().min(4).max(40),
  firstName: z.string().min(2).max(80),
  lastName: z.string().min(2).max(80),


  dateOfBirth: optionalString(30),
  placeOfBirth: optionalString(120),
  gender: optionalString(15),

  email: z
    .string()
    .email()
    .optional()
    .nullable()
    .or(z.literal('')),

  phone: optionalString(25),

  level: LEVEL_ENUM.optional().nullable().or(z.literal('')),
  parcours: PARCOURS_ENUM.optional().nullable().or(z.literal('')),

  address: optionalString(200),
  nationality: optionalString(60),
})

export const updateStudentSchema = createStudentSchema.partial()