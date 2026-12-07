import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}

export async function testConnection() {
  try {
    await prisma.$queryRaw`SELECT 1`
    console.log(':Base de données connectée')
    return true
  } catch (error) {
    console.error('❌ Erreur de connexion:', error.message)
    return false
  }
}

export default prisma