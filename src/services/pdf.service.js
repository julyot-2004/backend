import PDFDocument from 'pdfkit'
import path from 'path'
import { env } from '../config/env.js'
import { savePDF } from './storage.service.js'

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

      const colors = {
        primary: template?.primaryColor || '#0f2c5c',
        accent: template?.accentColor || '#c9a227',
        secondary: template?.secondaryColor || '#8b1a1a',
      }

      // Fond
      doc.rect(0, 0, doc.page.width, doc.page.height).fill('#fdfbf6')

      // Cadres
      doc.rect(20, 20, doc.page.width - 40, doc.page.height - 40)
        .lineWidth(4).strokeColor(colors.primary).stroke()

      doc.rect(30, 30, doc.page.width - 60, doc.page.height - 60)
        .lineWidth(2).strokeColor(colors.accent).stroke()

      // Header
      doc.fontSize(20).fillColor(colors.primary)
        .font('Times-Bold')
        .text("REPOBLIKAN'I MADAGASIKARA", 0, 60, { align: 'center' })

      doc.fontSize(11).fillColor(colors.accent)
        .font('Times-Italic')
        .text('Fitiavana - Tanindrazana - Fandrosoana', { align: 'center' })

      doc.fontSize(14).fillColor('#1a1a1a')
        .font('Times-Bold')
        .text("UNIVERSITE D'ANTANANARIVO", { align: 'center' })

      doc.fontSize(11).fillColor('#333')
        .font('Times-Roman')
        .text(attestation.establishment || "École Nationale d'Informatique", { align: 'center' })

      // Titre
      doc.moveDown(2)
      doc.fontSize(26).fillColor(colors.primary)
        .font('Times-Bold')
        .text(
          `DIPLOME DE ${(attestation.diploma || attestation.level || 'LICENCE PROFESSIONNELLE').toUpperCase()}`,
          { align: 'center', underline: true }
        )

      // Contenu
      doc.moveDown(1.5)
      doc.fontSize(13).fillColor('#1a1a1a').font('Times-Bold')
        .text('Conféré à :', 80, doc.y)

      doc.moveDown(0.5)
      doc.fontSize(28).fillColor(colors.primary).font('Times-Italic')
        .text(`${student.firstName} ${student.lastName}`, 80, doc.y, {
          underline: true,
        })

      doc.moveDown(1)
      doc.fontSize(12).fillColor('#1a1a1a').font('Times-Roman')
        .text(
          `Né(e) le : ${student.dateOfBirth ? new Date(student.dateOfBirth).toLocaleDateString('fr-FR') : '—'} à ${student.placeOfBirth || '—'}`,
          80
        )

      doc.moveDown(0.8)
      doc.fontSize(12).fillColor('#1a1a1a')
        .text(
          `Inscrit à l'${attestation.establishment} sous le N° ${student.matricule} — Année ${attestation.academicYear}`,
          80
        )

      doc.moveDown(0.5)
      doc.text(`Le Diplôme de : ${attestation.diploma || attestation.level}`, 80)
      doc.text(`Domaine : ${attestation.domaine || "Sciences de l'Ingénieur"}`, 80)
      doc.text(`Mention : ${attestation.mention1 || attestation.formation} — Parcours : ${attestation.parcours}`, 80)

      doc.moveDown(1.5)
      doc.fontSize(20).fillColor(colors.secondary).font('Times-Italic')
        .text(`Mention : ${attestation.mention || 'Bien'}`, 80)

      // QR code ambany havanana
      if (attestation.qrCodeData) {
        const qrBase64 = attestation.qrCodeData.replace(/^data:image\/\w+;base64,/, '')
        const qrBuffer = Buffer.from(qrBase64, 'base64')
        doc.image(qrBuffer, doc.page.width - 160, doc.page.height - 180, {
          width: 110,
          height: 110,
        })
      }

      // Signature
      const signY = doc.page.height - 130
      doc.fontSize(11).fillColor('#1a1a1a')
        .text('Le Directeur', 100, signY, { width: 200, align: 'center' })
        .text('Le Président', doc.page.width - 300, signY, { width: 200, align: 'center' })

      doc.moveDown(3)
      doc.fontSize(10).fillColor(colors.primary).font('Times-Bold')
        .text(attestation.directorName || 'RAHARISON Hery', 100, doc.y, { width: 200, align: 'center' })

      doc.text(attestation.presidentName || 'HAJALALAO Aimé Richard', doc.page.width - 300, doc.y - 12, { width: 200, align: 'center' })

      // Numéro
      doc.fontSize(9).fillColor('#666')
        .text(`N° : ${attestation.attestationNumber}`, 40, doc.page.height - 50)
        .text(`Code : ${attestation.verificationCode}`, 200, doc.page.height - 50)

      doc.end()
    } catch (err) {
      reject(err)
    }
  })
}