import { prisma } from '../../config/database.js'
import { ApiError } from '../../utils/ApiError.js'

export async function listTemplates() {
  return prisma.template.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } })
}

export async function getTemplate(id) {
  const t = await prisma.template.findUnique({ where: { id } })
  if (!t) throw new ApiError(404, 'Modèle introuvable')
  return t
}

export async function getDefault() {
  return prisma.template.findFirst({ where: { isDefault: true, isActive: true } })
}

export async function updateTemplate(id, data) {
  return prisma.template.update({
    where: { id },
    data: {
      name: data.name,
      description: data.description,
      primaryColor: data.primaryColor,
      accentColor: data.accentColor,
      secondaryColor: data.secondaryColor,
    },
  })
}