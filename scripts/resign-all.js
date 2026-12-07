import { PrismaClient } from '@prisma/client'
import { generateQRCodeDataURL } from '../src/services/qrcode.service.js'

const prisma = new PrismaClient()

async function main() {
  console.log('Régénération des QR codes...\n')

  const attestations = await prisma.attestation.findMany({
    where: { status: { in: ['SIGNED', 'DELIVERED', 'ACTIVE', 'ARCHIVED'] } },
    select: { id: true, attestationNumber: true },
    orderBy: { createdAt: 'desc' },
  })

  if (attestations.length === 0) {
    console.log('Aucune attestation signée trouvée.')
    return
  }

  console.log(`${attestations.length} attestation(s) à traiter\n`)

  let success = 0
  let failed = 0

  for (const att of attestations) {
    try {
      const { dataUrl, verifyUrl } = await generateQRCodeDataURL(att.attestationNumber)
      await prisma.attestation.update({
        where: { id: att.id },
        data: { qrCodeData: dataUrl },
      })
      success++
      console.log(`  OK ${att.attestationNumber}`)
      console.log(`     -> ${verifyUrl}`)
    } catch (err) {
      failed++
      console.error(`  FAIL ${att.attestationNumber} : ${err.message}`)
    }
  }

  console.log(`\nRésumé : ${success} succès, ${failed} échec(s)`)
  console.log('Terminé!\n')
}

main().catch((err) => {
  console.error('Erreur:', err)
  process.exit(1)
}).finally(() => prisma.$disconnect())
