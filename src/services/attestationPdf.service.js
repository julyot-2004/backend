// backend/src/services/attestationPdf.service.js
import PDFDocument from 'pdfkit'
import path from 'path'
import { prisma } from '../config/database.js'
import { env } from '../config/env.js'
import { savePDF } from './storage.service.js'

// ═══════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════

function fmtDateFr(d) {
  if (!d) return '—'
  try {
    return new Date(d).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
  } catch {
    return '—'
  }
}

function groupAttestationsByLevel(attestations) {
  const groups = {}
  attestations.forEach((att) => {
    const key = att.level || 'Non spécifié'
    if (!groups[key]) groups[key] = []
    groups[key].push(att)
  })

  return Object.fromEntries(
    Object.entries(groups).sort(([a], [b]) => {
      if (a === 'Non spécifié') return 1
      if (b === 'Non spécifié') return -1
      return a.localeCompare(b)
    })
  )
}

// ═══════════════════════════════════════════════════════════════
// PDF INDIVIDUEL (efa misy)
// ═══════════════════════════════════════════════════════════════

export async function generateAttestationPDF(attestation, student, template) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        layout: 'landscape',
        margin: 0,
        info: {
          Title: `Attestation ${attestation.attestationNumber}`,
          Author: attestation.establishment || "Université d'Antananarivo",
        },
      })

      const chunks = []
      doc.on('data', (c) => chunks.push(c))
      doc.on('end', async () => {
        const buffer = Buffer.concat(chunks)
        const filename = `${attestation.attestationNumber}.pdf`
        const filepath = await savePDF(filename, buffer)
        resolve({ filepath, buffer })
      })
      doc.on('error', reject)

      const colors = {
        primary: template?.primaryColor || '#0f2c5c',
        accent: template?.accentColor || '#c9a227',
        secondary: template?.secondaryColor || '#8b1a1a',
      }

      doc.rect(0, 0, doc.page.width, doc.page.height).fill('#fdfbf6')

      doc
        .rect(20, 20, doc.page.width - 40, doc.page.height - 40)
        .lineWidth(4)
        .strokeColor(colors.primary)
        .stroke()

      doc
        .rect(30, 30, doc.page.width - 60, doc.page.height - 60)
        .lineWidth(2)
        .strokeColor(colors.accent)
        .stroke()

      doc
        .fontSize(20)
        .fillColor(colors.primary)
        .font('Times-Bold')
        .text("REPOBLIKAN'I MADAGASIKARA", 0, 60, { align: 'center' })

      doc
        .fontSize(11)
        .fillColor(colors.accent)
        .font('Times-Italic')
        .text('Fitiavana - Tanindrazana - Fandrosoana', { align: 'center' })

      doc
        .fontSize(14)
        .fillColor('#1a1a1a')
        .font('Times-Bold')
        .text("UNIVERSITE D'ANTANANARIVO", { align: 'center' })

      doc
        .fontSize(11)
        .fillColor('#333')
        .font('Times-Roman')
        .text(attestation.establishment || "École Nationale d'Informatique", {
          align: 'center',
        })

      doc.moveDown(2)
      doc
        .fontSize(26)
        .fillColor(colors.primary)
        .font('Times-Bold')
        .text(
          `DIPLOME DE ${(attestation.diploma || attestation.level || 'LICENCE PROFESSIONNELLE').toUpperCase()}`,
          { align: 'center', underline: true }
        )

      doc.moveDown(1.5)
      doc.fontSize(13).fillColor('#1a1a1a').font('Times-Bold').text('Conféré à :', 80, doc.y)

      doc.moveDown(0.5)
      doc
        .fontSize(28)
        .fillColor(colors.primary)
        .font('Times-Italic')
        .text(`${student.firstName} ${student.lastName}`, 80, doc.y, { underline: true })

      doc.moveDown(1)
      doc
        .fontSize(12)
        .fillColor('#1a1a1a')
        .font('Times-Roman')
        .text(
          `Né(e) le : ${
            student.dateOfBirth
              ? new Date(student.dateOfBirth).toLocaleDateString('fr-FR')
              : '—'
          } à ${student.placeOfBirth || '—'}`,
          80
        )

      doc.moveDown(0.8)
      doc
        .fontSize(12)
        .fillColor('#1a1a1a')
        .text(
          `Inscrit à l'${attestation.establishment} sous le N° ${student.matricule} — Année ${attestation.academicYear}`,
          80
        )

      doc.moveDown(0.5)
      doc.text(`Le Diplôme de : ${attestation.diploma || attestation.level}`, 80)
      doc.text(`Domaine : ${attestation.domaine || "Sciences de l'Ingénieur"}`, 80)
      doc.text(
        `Mention : ${attestation.mention1 || attestation.formation} — Parcours : ${attestation.parcours}`,
        80
      )

      doc.moveDown(1.5)
      doc
        .fontSize(20)
        .fillColor(colors.secondary)
        .font('Times-Italic')
        .text(`Mention : ${attestation.mention || 'Bien'}`, 80)

      if (attestation.qrCodeData) {
        const qrBase64 = attestation.qrCodeData.replace(/^data:image\/\w+;base64,/, '')
        const qrBuffer = Buffer.from(qrBase64, 'base64')
        doc.image(qrBuffer, doc.page.width - 160, doc.page.height - 180, {
          width: 110,
          height: 110,
        })
      }

      const signY = doc.page.height - 130
      doc
        .fontSize(11)
        .fillColor('#1a1a1a')
        .text('Le Directeur', 100, signY, { width: 200, align: 'center' })
        .text('Le Président', doc.page.width - 300, signY, {
          width: 200,
          align: 'center',
        })

      doc.moveDown(3)
      doc
        .fontSize(10)
        .fillColor(colors.primary)
        .font('Times-Bold')
        .text(attestation.directorName || 'RAHARISON Hery', 100, doc.y, {
          width: 200,
          align: 'center',
        })

      doc.text(
        attestation.presidentName || 'HAJALALAO Aimé Richard',
        doc.page.width - 300,
        doc.y - 12,
        { width: 200, align: 'center' }
      )

      doc
        .fontSize(9)
        .fillColor('#666')
        .text(`N° : ${attestation.attestationNumber}`, 40, doc.page.height - 50)
        .text(`Code : ${attestation.verificationCode}`, 200, doc.page.height - 50)

      doc.end()
    } catch (err) {
      reject(err)
    }
  })
}

// ═══════════════════════════════════════════════════════════════
// EXPORT ALL — PDF groupé par niveau
// ═══════════════════════════════════════════════════════════════

export async function generateAllAttestationsPdfGrouped({
  formation,
  academicYear,
  status,
} = {}) {
  const where = {}
  if (formation) where.formation = formation
  if (academicYear) where.academicYear = academicYear
  if (status) where.status = status

  const attestations = await prisma.attestation.findMany({
    where,
    include: {
      student: true,
      template: true,
    },
    orderBy: [
      { level: 'asc' },
      { student: { lastName: 'asc' } },
      { student: { firstName: 'asc' } },
    ],
  })

  if (attestations.length === 0) {
    return { buffer: null, count: 0, groups: [] }
  }

  const grouped = groupAttestationsByLevel(attestations)

  const buffer = await buildGroupedPdf(attestations, grouped, {
    formation,
    academicYear,
    status,
  })

  return {
    buffer,
    count: attestations.length,
    groups: Object.keys(grouped).map((lvl) => ({
      level: lvl,
      count: grouped[lvl].length,
    })),
  }
}

// ═══════════════════════════════════════════════════════════════
// BUILD PDF GROUPÉ
// ═══════════════════════════════════════════════════════════════

function buildGroupedPdf(attestations, grouped, filters) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        layout: 'landscape',
        margin: 0,
        info: {
          Title: 'Attestations groupées par niveau',
          Author: 'Plateforme Attestations Scolaires',
          Subject: 'Recueil groupé par niveau',
          Creator: 'PDFKit',
        },
        bufferPages: true,
      })

      const chunks = []
      doc.on('data', (c) => chunks.push(c))
      doc.on('end', () => resolve(Buffer.concat(chunks)))
      doc.on('error', reject)

      const colors = {
        primary: '#0f2c5c',
        accent: '#c9a227',
        secondary: '#8b1a1a',
      }

      const PAGE_W = doc.page.width
      const PAGE_H = doc.page.height
      const MARGIN = 40
      const CONTENT_W = PAGE_W - MARGIN * 2

      // ═══════════════════════════════════════════════════════════
      // PAGE 1 — COUVERTURE
      // ═══════════════════════════════════════════════════════════

      doc.rect(0, 0, PAGE_W, PAGE_H).fill('#fdfbf6')

      doc
        .rect(20, 20, PAGE_W - 40, PAGE_H - 40)
        .lineWidth(4)
        .strokeColor(colors.primary)
        .stroke()

      doc
        .rect(30, 30, PAGE_W - 60, PAGE_H - 60)
        .lineWidth(2)
        .strokeColor(colors.accent)
        .stroke()

      doc.rect(30, 30, PAGE_W - 60, 8).fill(colors.primary)
      doc.rect(30, 38, PAGE_W - 60, 3).fill(colors.accent)

      doc
        .fontSize(16)
        .fillColor(colors.primary)
        .font('Times-Bold')
        .text("REPOBLIKAN'I MADAGASIKARA", 0, 80, { align: 'center' })

      doc
        .fontSize(10)
        .fillColor(colors.accent)
        .font('Times-Italic')
        .text('Fitiavana - Tanindrazana - Fandrosoana', { align: 'center' })

      doc.moveDown(0.5)
      doc
        .fontSize(13)
        .fillColor('#1a1a1a')
        .font('Times-Bold')
        .text("UNIVERSITE D'ANTANANARIVO", { align: 'center' })

      doc
        .moveTo(PAGE_W / 2 - 100, 175)
        .lineTo(PAGE_W / 2 + 100, 175)
        .lineWidth(2)
        .strokeColor(colors.accent)
        .stroke()

      doc.moveDown(1)
      doc
        .fontSize(28)
        .fillColor(colors.primary)
        .font('Times-Bold')
        .text('RECUEIL DES ATTESTATIONS', { align: 'center' })

      doc.moveDown(0.3)
      doc
        .fontSize(14)
        .fillColor(colors.secondary)
        .font('Times-Italic')
        .text('Groupées par niveau', { align: 'center' })

      const statsY = 270

      doc
        .fontSize(52)
        .fillColor(colors.primary)
        .font('Times-Bold')
        .text(String(attestations.length), 0, statsY, {
          align: 'center',
          width: PAGE_W,
        })

      doc
        .fontSize(12)
        .fillColor('#666')
        .font('Times-Roman')
        .text('attestation(s) au total', 0, statsY + 65, {
          align: 'center',
          width: PAGE_W,
        })

      const levelsCount = Object.keys(grouped).length
      doc
        .fontSize(14)
        .fillColor('#1a1a1a')
        .font('Times-Bold')
        .text(
          `${levelsCount} niveau${levelsCount > 1 ? 'x' : ''}`,
          0,
          statsY + 105,
          { align: 'center', width: PAGE_W }
        )

      let filterY = statsY + 150
      if (filters.formation || filters.academicYear || filters.status) {
        doc
          .roundedRect(MARGIN + 80, filterY, CONTENT_W - 160, 90, 8)
          .fillAndStroke('#ffffff', colors.accent)

        doc
          .fontSize(9)
          .fillColor('#94a3b8')
          .font('Times-Bold')
          .text('FILTRES APPLIQUÉS', MARGIN + 100, filterY + 12, {
            width: CONTENT_W - 200,
          })

        let y = filterY + 30
        doc.fontSize(10).fillColor('#475569').font('Times-Roman')

        if (filters.formation) {
          doc.text(`• Formation : ${filters.formation}`, MARGIN + 100, y)
          y += 15
        }
        if (filters.academicYear) {
          doc.text(`• Année académique : ${filters.academicYear}`, MARGIN + 100, y)
          y += 15
        }
        if (filters.status) {
          doc.text(`• Statut : ${filters.status}`, MARGIN + 100, y)
        }
      }

      doc
        .fontSize(9)
        .fillColor('#666')
        .font('Times-Roman')
        .text(
          `Document généré le ${fmtDateFr(new Date())} à ${new Date().toLocaleTimeString(
            'fr-FR',
            { hour: '2-digit', minute: '2-digit' }
          )}`,
          0,
          PAGE_H - 60,
          { align: 'center', width: PAGE_W }
        )

      doc
        .fontSize(10)
        .fillColor(colors.primary)
        .font('Times-Bold')
        .text('Plateforme Attestations Scolaires', 0, PAGE_H - 40, {
          align: 'center',
          width: PAGE_W,
        })

      // ═══════════════════════════════════════════════════════════
      // PAGE 2 — TABLE DES MATIÈRES
      // ═══════════════════════════════════════════════════════════

      doc.addPage()
      doc.rect(0, 0, PAGE_W, PAGE_H).fill('#fdfbf6')
      doc
        .rect(20, 20, PAGE_W - 40, PAGE_H - 40)
        .lineWidth(3)
        .strokeColor(colors.primary)
        .stroke()
      doc
        .rect(30, 30, PAGE_W - 60, PAGE_H - 60)
        .lineWidth(1.5)
        .strokeColor(colors.accent)
        .stroke()

      doc
        .fontSize(22)
        .fillColor(colors.primary)
        .font('Times-Bold')
        .text('TABLE DES MATIÈRES', 0, 70, {
          align: 'center',
          width: PAGE_W,
        })

      doc
        .moveTo(PAGE_W / 2 - 80, 110)
        .lineTo(PAGE_W / 2 + 80, 110)
        .lineWidth(1.5)
        .strokeColor(colors.accent)
        .stroke()

      let tocY = 150
      const levels = Object.keys(grouped)

      levels.forEach((level, i) => {
        const count = grouped[level].length

        if (i % 2 === 0) {
          doc.rect(MARGIN, tocY - 6, CONTENT_W, 30).fill('#f5efe0')
        }

        doc
          .fontSize(12)
          .fillColor(colors.accent)
          .font('Times-Bold')
          .text(String(i + 1).padStart(2, '0'), MARGIN + 10, tocY + 2, {
            width: 40,
          })

        doc
          .fontSize(14)
          .fillColor(colors.primary)
          .font('Times-Bold')
          .text(level, MARGIN + 60, tocY, {
            width: CONTENT_W - 260,
          })

        doc
          .fontSize(11)
          .fillColor('#666')
          .font('Times-Roman')
          .text(
            `${count} attestation${count > 1 ? 's' : ''}`,
            PAGE_W - MARGIN - 200,
            tocY + 2,
            { width: 180, align: 'right' }
          )

        tocY += 30

        if (tocY > PAGE_H - 100 && i < levels.length - 1) {
          doc.addPage()
          doc.rect(0, 0, PAGE_W, PAGE_H).fill('#fdfbf6')
          doc
            .rect(20, 20, PAGE_W - 40, PAGE_H - 40)
            .lineWidth(3)
            .strokeColor(colors.primary)
            .stroke()
          doc
            .rect(30, 30, PAGE_W - 60, PAGE_H - 60)
            .lineWidth(1.5)
            .strokeColor(colors.accent)
            .stroke()
          tocY = 80
        }
      })

      // ═══════════════════════════════════════════════════════════
      // SECTIONS — UNE PAR NIVEAU
      // ═══════════════════════════════════════════════════════════

      levels.forEach((level, groupIdx) => {
        doc.addPage()
        doc.rect(0, 0, PAGE_W, PAGE_H).fill('#fdfbf6')
        doc
          .rect(20, 20, PAGE_W - 40, PAGE_H - 40)
          .lineWidth(3)
          .strokeColor(colors.primary)
          .stroke()
        doc
          .rect(30, 30, PAGE_W - 60, PAGE_H - 60)
          .lineWidth(1.5)
          .strokeColor(colors.accent)
          .stroke()

        const levelAtt = grouped[level]

        doc.rect(30, 30, PAGE_W - 60, 70).fill(colors.primary)
        doc.rect(30, 100, PAGE_W - 60, 4).fill(colors.accent)

        doc
          .fontSize(10)
          .fillColor(colors.accent)
          .font('Times-Bold')
          .text(`NIVEAU ${groupIdx + 1} / ${levels.length}`, MARGIN + 20, 45, {
            width: CONTENT_W - 40,
          })

        doc
          .fontSize(22)
          .fillColor('#ffffff')
          .font('Times-Bold')
          .text(level.toUpperCase(), MARGIN + 20, 65, {
            width: CONTENT_W - 40,
          })

        doc
          .fontSize(10)
          .fillColor('#e0e7ff')
          .font('Times-Roman')
          .text(
            `${levelAtt.length} attestation${levelAtt.length > 1 ? 's' : ''}`,
            PAGE_W - MARGIN - 220,
            65,
            { width: 200, align: 'right' }
          )

        const headers = [
          { label: 'N°', w: 40 },
          { label: 'Étudiant', w: 160 },
          { label: 'Matricule', w: 100 },
          { label: 'Formation', w: 180 },
          { label: 'Année', w: 80 },
          { label: 'Date', w: 90 },
          { label: 'Statut', w: 100 },
        ]

        const drawTableHeader = (yPos) => {
          doc.rect(MARGIN, yPos - 5, CONTENT_W, 26).fill(colors.primary)
          let x = MARGIN + 10
          doc.fontSize(9).fillColor('#ffffff').font('Times-Bold')
          headers.forEach((h) => {
            doc.text(h.label.toUpperCase(), x, yPos, { width: h.w })
            x += h.w
          })
        }

        let y = 140
        drawTableHeader(y)
        y += 26

        levelAtt.forEach((att, idx) => {
          const rowH = 24

          if (y > PAGE_H - 80) {
            doc.addPage()
            doc.rect(0, 0, PAGE_W, PAGE_H).fill('#fdfbf6')
            doc
              .rect(20, 20, PAGE_W - 40, PAGE_H - 40)
              .lineWidth(3)
              .strokeColor(colors.primary)
              .stroke()
            doc
              .rect(30, 30, PAGE_W - 60, PAGE_H - 60)
              .lineWidth(1.5)
              .strokeColor(colors.accent)
              .stroke()

            y = 60
            drawTableHeader(y)
            y += 26
          }

          if (idx % 2 === 0) {
            doc.rect(MARGIN, y - 4, CONTENT_W, rowH).fill('#faf6ec')
          }

          doc
            .moveTo(MARGIN, y + rowH - 4)
            .lineTo(PAGE_W - MARGIN, y + rowH - 4)
            .lineWidth(0.3)
            .strokeColor('#e5dcc8')
            .stroke()

          let x = MARGIN + 10

          doc
            .fontSize(9)
            .fillColor('#666')
            .font('Times-Roman')
            .text(String(idx + 1).padStart(2, '0'), x, y + 3, {
              width: headers[0].w,
            })
          x += headers[0].w

          const studentName = `${att.student?.firstName || ''} ${att.student?.lastName || ''}`.trim()
          doc
            .fontSize(9.5)
            .fillColor(colors.primary)
            .font('Times-Bold')
            .text(studentName || '—', x, y + 3, {
              width: headers[1].w,
              ellipsis: true,
            })
          x += headers[1].w

          doc
            .fontSize(8)
            .fillColor('#475569')
            .font('Courier')
            .text(att.student?.matricule || '—', x, y + 4, {
              width: headers[2].w,
              ellipsis: true,
            })
          x += headers[2].w

          doc
            .fontSize(9)
            .fillColor('#334155')
            .font('Times-Roman')
            .text(att.formation || '—', x, y + 3, {
              width: headers[3].w,
              ellipsis: true,
            })
          x += headers[3].w

          doc
            .fontSize(9)
            .fillColor('#334155')
            .font('Times-Roman')
            .text(att.academicYear || '—', x, y + 3, { width: headers[4].w })
          x += headers[4].w

          doc
            .fontSize(8.5)
            .fillColor('#666')
            .font('Times-Roman')
            .text(fmtDateFr(att.issueDate || att.createdAt), x, y + 4, {
              width: headers[5].w,
            })
          x += headers[5].w

          const statusColors = {
            ACTIVE: '#059669',
            SIGNED: '#2563eb',
            VALIDATED: '#4f46e5',
            DELIVERED: '#7c3aed',
            REVOKED: colors.secondary,
            ARCHIVED: '#94a3b8',
            DRAFT: '#64748b',
          }
          doc
            .fontSize(8)
            .fillColor(statusColors[att.status] || '#666')
            .font('Times-Bold')
            .text(att.status || '—', x, y + 4, { width: headers[6].w })

          y += rowH
        })

        y += 15
        if (y < PAGE_H - 60) {
          doc
            .fontSize(9)
            .fillColor('#999')
            .font('Times-Italic')
            .text(
              `— Fin de la section "${level}" (${levelAtt.length} attestation${
                levelAtt.length > 1 ? 's' : ''
              }) —`,
              MARGIN,
              y,
              { width: CONTENT_W, align: 'center' }
            )
        }
      })

      // ═══════════════════════════════════════════════════════════
      // PAGE FINALE — RÉCAPITULATIF
      // ═══════════════════════════════════════════════════════════

      doc.addPage()
      doc.rect(0, 0, PAGE_W, PAGE_H).fill('#fdfbf6')
      doc
        .rect(20, 20, PAGE_W - 40, PAGE_H - 40)
        .lineWidth(4)
        .strokeColor(colors.primary)
        .stroke()
      doc
        .rect(30, 30, PAGE_W - 60, PAGE_H - 60)
        .lineWidth(2)
        .strokeColor(colors.accent)
        .stroke()
      doc.rect(30, 30, PAGE_W - 60, 8).fill(colors.primary)
      doc.rect(30, 38, PAGE_W - 60, 3).fill(colors.accent)

      doc
        .fontSize(24)
        .fillColor(colors.primary)
        .font('Times-Bold')
        .text('RÉCAPITULATIF GÉNÉRAL', 0, 80, {
          align: 'center',
          width: PAGE_W,
        })

      doc
        .roundedRect(MARGIN + 150, 150, CONTENT_W - 300, 100, 10)
        .fillAndStroke('#ffffff', colors.accent)

      doc
        .fontSize(11)
        .fillColor('#666')
        .font('Times-Roman')
        .text('TOTAL DES ATTESTATIONS', MARGIN + 170, 165, {
          width: CONTENT_W - 340,
          align: 'center',
        })

      doc
        .fontSize(44)
        .fillColor(colors.primary)
        .font('Times-Bold')
        .text(String(attestations.length), MARGIN + 170, 185, {
          width: CONTENT_W - 340,
          align: 'center',
        })

      let recY = 290

      doc
        .fontSize(14)
        .fillColor(colors.primary)
        .font('Times-Bold')
        .text('Répartition par niveau', MARGIN + 150, recY, {
          width: CONTENT_W - 300,
        })

      recY += 30

      Object.entries(grouped).forEach(([level, list], i) => {
        if (i % 2 === 0) {
          doc.rect(MARGIN + 150, recY - 5, CONTENT_W - 300, 26).fill('#f5efe0')
        }

        doc
          .fontSize(12)
          .fillColor(colors.primary)
          .font('Times-Bold')
          .text(level, MARGIN + 165, recY, { width: 200 })

        doc
          .fontSize(11)
          .fillColor('#475569')
          .font('Times-Roman')
          .text(
            `${list.length} attestation${list.length > 1 ? 's' : ''}`,
            PAGE_W - MARGIN - 350,
            recY,
            { width: 200, align: 'right' }
          )

        recY += 26

        if (recY > PAGE_H - 100) {
          doc.addPage()
          recY = 60
        }
      })

      const signY = PAGE_H - 140

      doc
        .fontSize(11)
        .fillColor('#1a1a1a')
        .font('Times-Bold')
        .text('Le Directeur des Études', PAGE_W / 2 - 250, signY, {
          width: 200,
          align: 'center',
        })
        .text("Le Président de l'Université", PAGE_W / 2 + 50, signY, {
          width: 200,
          align: 'center',
        })

      doc
        .fontSize(9)
        .fillColor('#666')
        .font('Times-Italic')
        .text(
          `Document généré le ${fmtDateFr(
            new Date()
          )} — Plateforme Attestations Scolaires`,
          0,
          PAGE_H - 50,
          { align: 'center', width: PAGE_W }
        )

      // ═══════════════════════════════════════════════════════════
      // PIED DE PAGE (numérotation)
      // ═══════════════════════════════════════════════════════════

      const range = doc.bufferedPageRange()
      const totalPages = range.count

      for (let i = 0; i < totalPages; i++) {
        doc.switchToPage(range.start + i)

        if (i === 0) continue

        doc
          .moveTo(MARGIN, PAGE_H - 45)
          .lineTo(PAGE_W - MARGIN, PAGE_H - 45)
          .lineWidth(0.5)
          .strokeColor('#e5dcc8')
          .stroke()

        doc
          .fontSize(8)
          .fillColor('#94a3b8')
          .font('Times-Roman')
          .text('Plateforme Attestations Scolaires', MARGIN, PAGE_H - 35, {
            width: CONTENT_W / 2,
          })

        doc
          .fontSize(8)
          .fillColor(colors.primary)
          .font('Times-Bold')
          .text(`Page ${i + 1} / ${totalPages}`, PAGE_W / 2, PAGE_H - 35, {
            width: CONTENT_W / 2,
            align: 'right',
          })
      }

      doc.end()
    } catch (err) {
      reject(err)
    }
  })
}

export default {
  generateAttestationPDF,
  generateAllAttestationsPdfGrouped,
}