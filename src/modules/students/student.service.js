// backend/src/modules/students/student.service.js
import { prisma } from '../../config/database.js'
import { ApiError } from '../../utils/ApiError.js'

const DEFAULT_FORMATION = 'Informatique'

function normalizeOptional(value) {
  if (value === undefined || value === null || value === '') return null
  return value
}

// ⭐ VAOVAO: Makà ny matricule manaraka
export async function getNextMatricule() {
  // Makà étudiants rehetra manomboka amin'ny "ETUD"
  const students = await prisma.student.findMany({
    where: {
      matricule: { startsWith: 'ETUD' },
    },
    select: { matricule: true },
  })

  let maxNum = 0
  for (const s of students) {
    // Format: ETUD-001, ETUD-002, ETUD-10, ETUD001...
    const match = String(s.matricule).match(/^ETUD-?(\d+)$/i)
    if (match) {
      const num = parseInt(match[1], 10)
      if (!isNaN(num) && num > maxNum) maxNum = num
    }
  }

  const nextNum = maxNum + 1
  // PadStart(3) → ETUD-001, ETUD-010, ETUD-100, ETUD-1000...
  const padded = String(nextNum).padStart(3, '0')

  return `ETUD-${padded}`
}

// ═══════════════════════════════════════════════════════════════
// LIST
// ═══════════════════════════════════════════════════════════════

export async function listStudents({
  search,
  level,
  parcours,
  page = 1,
  limit = 50,
}) {
  const where = {}

  if (search) {
    where.OR = [
      { firstName: { contains: search } },
      { lastName: { contains: search } },
      { matricule: { contains: search } },
      { email: { contains: search } },
    ]
  }

  if (level) where.level = level
  if (parcours) where.parcours = parcours

  const pageNum = parseInt(page) || 1
  const limitNum = parseInt(limit) || 50

  const [students, total] = await Promise.all([
    prisma.student.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (pageNum - 1) * limitNum,
      take: limitNum,
    }),
    prisma.student.count({ where }),
  ])

  return {
    data: students,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum),
    },
  }
}

// ═══════════════════════════════════════════════════════════════
// GET
// ═══════════════════════════════════════════════════════════════

export async function getStudent(id) {
  const student = await prisma.student.findUnique({
    where: { id },
    include: {
      attestations: {
        orderBy: { createdAt: 'desc' },
        take: 10,
      },
    },
  })
  if (!student) throw new ApiError(404, 'Étudiant introuvable')
  return student
}

// ═══════════════════════════════════════════════════════════════
// CREATE
// ═══════════════════════════════════════════════════════════════

export async function createStudent(data) {
  const existing = await prisma.student.findUnique({
    where: { matricule: data.matricule },
  })
  if (existing) throw new ApiError(400, 'Matricule déjà utilisé')

  return prisma.student.create({
    data: {
      matricule: data.matricule,
      firstName: data.firstName,
      lastName: data.lastName,
      dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
      placeOfBirth: normalizeOptional(data.placeOfBirth),
      gender: normalizeOptional(data.gender),
      email: normalizeOptional(data.email),
      phone: normalizeOptional(data.phone),
      formation: DEFAULT_FORMATION,
      level: normalizeOptional(data.level),
      parcours: normalizeOptional(data.parcours),
      address: normalizeOptional(data.address),
      nationality: normalizeOptional(data.nationality),
    },
  })
}

// ═══════════════════════════════════════════════════════════════
// UPDATE
// ═══════════════════════════════════════════════════════════════

export async function updateStudent(id, data) {
  const existing = await prisma.student.findUnique({ where: { id } })
  if (!existing) throw new ApiError(404, 'Étudiant introuvable')

  if (data.matricule && data.matricule !== existing.matricule) {
    const duplicate = await prisma.student.findUnique({
      where: { matricule: data.matricule },
    })
    if (duplicate) throw new ApiError(400, 'Matricule déjà utilisé')
  }

  return prisma.student.update({
    where: { id },
    data: {
      matricule: data.matricule ?? existing.matricule,
      firstName: data.firstName ?? existing.firstName,
      lastName: data.lastName ?? existing.lastName,
      dateOfBirth: data.dateOfBirth
        ? new Date(data.dateOfBirth)
        : existing.dateOfBirth,
      placeOfBirth: normalizeOptional(data.placeOfBirth),
      gender: normalizeOptional(data.gender),
      email: normalizeOptional(data.email),
      phone: normalizeOptional(data.phone),
      formation: DEFAULT_FORMATION,
      level: normalizeOptional(data.level),
      parcours: normalizeOptional(data.parcours),
      address: normalizeOptional(data.address),
      nationality: normalizeOptional(data.nationality),
    },
  })
}

// ═══════════════════════════════════════════════════════════════
// DELETE
// ═══════════════════════════════════════════════════════════════

export async function deleteStudent(id) {
  const student = await prisma.student.findUnique({
    where: { id },
    include: { _count: { select: { attestations: true } } },
  })
  if (!student) throw new ApiError(404, 'Étudiant introuvable')

  if (student._count.attestations > 0) {
    throw new ApiError(
      400,
      `Impossible de supprimer: cet étudiant a ${student._count.attestations} attestation(s) associée(s)`
    )
  }

  await prisma.student.delete({ where: { id } })
  return true
}