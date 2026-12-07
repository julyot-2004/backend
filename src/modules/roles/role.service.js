import { prisma } from '../../config/database.js'
import { ApiError } from '../../utils/ApiError.js'

export async function listRoles() {
  return prisma.role.findMany({
    include: {
      _count: { select: { users: true, permissions: true } },
    },
    orderBy: { name: 'asc' },
  })
}

export async function getRole(id) {
  const role = await prisma.role.findUnique({
    where: { id },
    include: {
      permissions: { include: { permission: true } },
    },
  })
  if (!role) throw new ApiError(404, 'Rôle introuvable')
  return role
}

export async function createRole(data) {
  const existing = await prisma.role.findUnique({ where: { name: data.name } })
  if (existing) throw new ApiError(400, 'Rôle déjà existant')

  const role = await prisma.role.create({
    data: {
      name: data.name,
      label: data.label,
      description: data.description,
    },
  })

  if (data.permissions?.length) {
    await prisma.rolePermission.createMany({
      data: data.permissions.map((pid) => ({
        roleId: role.id,
        permissionId: pid,
      })),
    })
  }

  return getRole(role.id)
}

export async function updateRole(id, data) {
  await prisma.role.update({
    where: { id },
    data: {
      label: data.label,
      description: data.description,
    },
  })

  if (data.permissions) {
    await prisma.rolePermission.deleteMany({ where: { roleId: id } })
    if (data.permissions.length) {
      await prisma.rolePermission.createMany({
        data: data.permissions.map((pid) => ({
          roleId: id,
          permissionId: pid,
        })),
      })
    }
  }

  return getRole(id)
}

export async function deleteRole(id) {
  const role = await prisma.role.findUnique({ where: { id } })
  if (!role) throw new ApiError(404, 'Rôle introuvable')
  if (role.isSystem) throw new ApiError(400, 'Impossible de supprimer un rôle système')

  await prisma.role.delete({ where: { id } })
  return true
}