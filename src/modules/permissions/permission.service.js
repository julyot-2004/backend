import { prisma } from '../../config/database.js'

export async function listPermissions() {
  return prisma.permission.findMany({
    orderBy: [{ category: 'asc' }, { name: 'asc' }],
  })
}

export async function listGrouped() {
  const perms = await listPermissions()
  return perms.reduce((acc, p) => {
    const cat = p.category || 'other'
    if (!acc[cat]) acc[cat] = []
    acc[cat].push(p)
    return acc
  }, {})
}