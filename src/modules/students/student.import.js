// backend/src/modules/students/student.import.js
import { parse } from 'csv-parse/sync'
import { prisma } from '../../config/database.js'

const DEFAULT_FORMATION = 'Informatique'

export async function importStudentsFromCSV(buffer) {
  const records = parse(buffer, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  })

  const results = { created: 0, skipped: 0, errors: [] }

  for (const row of records) {
    try {
      const existing = await prisma.student.findUnique({
        where: { matricule: row.matricule },
      })
      if (existing) {
        results.skipped++
        continue
      }

      await prisma.student.create({
        data: {
          matricule: row.matricule,
          firstName: row.firstName,
          lastName: row.lastName,
          dateOfBirth: row.dateOfBirth ? new Date(row.dateOfBirth) : null,
          placeOfBirth: row.placeOfBirth || null,
          gender: row.gender || null,
          email: row.email || null,
          phone: row.phone || null,
          formation: DEFAULT_FORMATION,       // ⭐ Forcé
          level: row.level || null,
          parcours: row.parcours || null,
          address: row.address || null,
          nationality: row.nationality || null,
        },
      })
      results.created++
    } catch (err) {
      results.errors.push({ row: row.matricule, error: err.message })
    }
  }

  return results
}