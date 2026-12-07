import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'
import dotenv from 'dotenv'

dotenv.config()

const prisma = new PrismaClient()
const PERMISSIONS = [
  { name: 'user:read', label: 'Voir les utilisateurs', category: 'user' },
  { name: 'user:create', label: 'Créer un utilisateur', category: 'user' },
  { name: 'user:update', label: 'Modifier un utilisateur', category: 'user' },
  { name: 'user:delete', label: 'Supprimer un utilisateur', category: 'user' },
  { name: 'user:activate', label: 'Activer/désactiver un utilisateur', category: 'user' },
  { name: 'role:read', label: 'Voir les rôles', category: 'role' },
  { name: 'role:create', label: 'Créer un rôle', category: 'role' },
  { name: 'role:update', label: 'Modifier un rôle', category: 'role' },
  { name: 'role:delete', label: 'Supprimer un rôle', category: 'role' },
  { name: 'permission:read', label: 'Voir les permissions', category: 'permission' },
  { name: 'permission:create', label: 'Créer une permission', category: 'permission' },
  { name: 'permission:update', label: 'Modifier une permission', category: 'permission' },
  { name: 'permission:delete', label: 'Supprimer une permission', category: 'permission' },
  { name: 'student:read', label: 'Voir les étudiants', category: 'student' },
  { name: 'student:create', label: 'Créer un étudiant', category: 'student' },
  { name: 'student:update', label: 'Modifier un étudiant', category: 'student' },
  { name: 'student:delete', label: 'Supprimer un étudiant', category: 'student' },
  { name: 'student:import', label: 'Importer des étudiants', category: 'student' },
  { name: 'attestation:read', label: 'Voir les attestations', category: 'attestation' },
  { name: 'attestation:create', label: 'Créer une attestation', category: 'attestation' },
  { name: 'attestation:update', label: 'Modifier une attestation', category: 'attestation' },
  { name: 'attestation:validate', label: 'Valider une attestation', category: 'attestation' },
  { name: 'attestation:sign', label: 'Signer une attestation', category: 'attestation' },
  { name: 'attestation:deliver', label: 'Délivrer une attestation', category: 'attestation' },
  { name: 'attestation:revoke', label: 'Révoquer une attestation', category: 'attestation' },
  { name: 'attestation:archive', label: 'Archiver une attestation', category: 'attestation' },
  { name: 'attestation:download', label: 'Télécharger le PDF', category: 'attestation' },
  { name: 'template:read', label: 'Voir les modèles', category: 'template' },
  { name: 'template:update', label: 'Changer le modèle', category: 'template' },
  { name: 'logo:upload', label: 'Uploader un logo', category: 'logo' },
  { name: 'logo:delete', label: 'Supprimer un logo', category: 'logo' },
  { name: 'verification:read', label: 'Voir les vérifications', category: 'verification' },
  { name: 'audit:read', label: "Voir le journal d'audit", category: 'audit' },
  { name: 'security:read', label: 'Voir les événements de sécurité', category: 'security' },
  { name: 'security:resolve', label: 'Résoudre un événement', category: 'security' },
  { name: 'notification:read', label: 'Voir les notifications', category: 'notification' },
  { name: 'dashboard:read', label: 'Voir le tableau de bord', category: 'dashboard' },
]
const ROLES = [
  {
    name: 'ADMIN',
    label: 'Administrateur',
    description: 'Gestion complète de la plateforme',
    isSystem: true,
    permissions: 'ALL',
  },
  {
    name: 'VERIFIER',
    label: 'Agent de vérification',
    description: 'Vérification et consultation',
    isSystem: true,
    permissions: [
      'attestation:read',
      'attestation:download',
      'verification:read',
      'notification:read',
      'dashboard:read',
    ],
  },
]
const TEMPLATES = [
  {
    name: 'Classique',
    slug: 'classique',
    description: 'Cadre triple navy & or — style traditionnel',
    primaryColor: '#0f2c5c',
    accentColor: '#c9a227',
    secondaryColor: '#8b1a1a',
    isDefault: true,
  },
  {
    name: 'Moderne',
    slug: 'moderne',
    description: 'Design épuré — bleu moderne',
    primaryColor: '#0f172a',
    accentColor: '#3b82f6',
    secondaryColor: '#8b5cf6',
  },
  {
    name: 'Émeraude',
    slug: 'emeraude',
    description: 'Palette verte — élégance naturelle',
    primaryColor: '#065f46',
    accentColor: '#10b981',
    secondaryColor: '#84cc16',
  },
  {
    name: 'Bordeaux',
    slug: 'bordeaux',
    description: 'Rouge profond — prestige universitaire',
    primaryColor: '#7f1d1d',
    accentColor: '#f59e0b',
    secondaryColor: '#0f2c5c',
  },
]
async function main() {
  console.log('🌱 Démarrage du seed...\n')
  console.log('📋 Création des permissions...')
  const createdPermissions = {}

  for (const p of PERMISSIONS) {
    const perm = await prisma.permission.upsert({
      where: { name: p.name },
      update: {
        label: p.label,
        category: p.category,
      },
      create: p,
    })
    createdPermissions[p.name] = perm
  }
  console.log(`   ✅ ${PERMISSIONS.length} permissions créées\n`)
  console.log('🧹 Nettoyage des rôles existants...')
  await prisma.userRole.deleteMany({
    where: {
      role: {
        name: {
          notIn: ['ADMIN', 'VERIFIER'],
        },
      },
    },
  })

  await prisma.rolePermission.deleteMany({
    where: {
      role: {
        name: {
          notIn: ['ADMIN', 'VERIFIER'],
        },
      },
    },
  })

  await prisma.role.deleteMany({
    where: {
      name: {
        notIn: ['ADMIN', 'VERIFIER'],
      },
    },
  })

  console.log('   ✅ Anciens rôles supprimés\n')

  console.log('🎭 Création des rôles (2)...')

  for (const r of ROLES) {
    const role = await prisma.role.upsert({
      where: { name: r.name },
      update: {
        label: r.label,
        description: r.description,
      },
      create: {
        name: r.name,
        label: r.label,
        description: r.description,
        isSystem: r.isSystem,
      },
    })
    let permissionNames = []

    if (r.permissions === 'ALL') {
      permissionNames = Object.keys(createdPermissions)
    } else {
      permissionNames = r.permissions
    }
    await prisma.rolePermission.deleteMany({
      where: { roleId: role.id },
    })
    for (const permName of permissionNames) {
      const perm = createdPermissions[permName]
      if (perm) {
        await prisma.rolePermission.create({
          data: {
            roleId: role.id,
            permissionId: perm.id,
          },
        })
      }
    }

    console.log(`   ✅ ${r.label} — ${permissionNames.length} permissions`)
  }
  console.log('')
  console.log('🎨 Création des templates...')

  for (const t of TEMPLATES) {
    await prisma.template.upsert({
      where: { slug: t.slug },
      update: {
        name: t.name,
        description: t.description,
        primaryColor: t.primaryColor,
        accentColor: t.accentColor,
        secondaryColor: t.secondaryColor,
      },
      create: t,
    })
    console.log(`   ✅ ${t.name}`)
  }
  console.log('')
  console.log('👤 Création de l\'Admin...')

  const adminEmail = 'adminuniversiter@gmail.mg'
  const adminPassword = 'julyot2004'

  const adminHash = await bcrypt.hash(
    adminPassword,
    parseInt(process.env.BCRYPT_ROUNDS || '12')
  )

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      passwordHash: adminHash,
      status: 'ACTIVE',
    },
    create: {
      firstName: 'Admin',
      lastName: 'Principal',
      email: adminEmail,
      passwordHash: adminHash,
      status: 'ACTIVE',
    },
  })
  const adminRole = await prisma.role.findUnique({
    where: { name: 'ADMIN' },
  })

  if (adminRole) {
    await prisma.userRole.upsert({
      where: {
        userId_roleId: {
          userId: admin.id,
          roleId: adminRole.id,
        },
      },
      update: {},
      create: {
        userId: admin.id,
        roleId: adminRole.id,
      },
    })
  }

  console.log(`   ✅ Admin créé`)
  console.log(`   📧 Email: ${adminEmail}`)
  console.log(`   🔑 Password: ${adminPassword}\n`)
  console.log('👤 Création de l\'Agent de vérification...')

  const verifierEmail = 'verifier@etablissement.mg'
  const verifierPassword = 'verifier123'

  const verifierHash = await bcrypt.hash(
    verifierPassword,
    parseInt(process.env.BCRYPT_ROUNDS || '12')
  )

  const verifier = await prisma.user.upsert({
    where: { email: verifierEmail },
    update: {
      passwordHash: verifierHash,
      status: 'ACTIVE',
    },
    create: {
      firstName: 'Hery',
      lastName: 'Rasoa',
      email: verifierEmail,
      passwordHash: verifierHash,
      status: 'ACTIVE',
    },
  })
  const verifierRole = await prisma.role.findUnique({
    where: { name: 'VERIFIER' },
  })

  if (verifierRole) {
    await prisma.userRole.upsert({
      where: {
        userId_roleId: {
          userId: verifier.id,
          roleId: verifierRole.id,
        },
      },
      update: {},
      create: {
        userId: verifier.id,
        roleId: verifierRole.id,
      },
    })
  }

  console.log(`   ✅ Agent de vérification créé`)
  console.log(`   📧 Email: ${verifierEmail}`)
  console.log(`   🔑 Password: ${verifierPassword}\n`)
  const finalRoles = await prisma.role.findMany({
    include: {
      _count: {
        select: { permissions: true, users: true },
      },
    },
  })

  console.log('═══════════════════════════════════════════════════════')
  console.log('📊 RÉSUMÉ')
  console.log('═══════════════════════════════════════════════════════')
  for (const r of finalRoles) {
    console.log(
      `   ${r.label.padEnd(25)} | ${r._count.permissions} permissions | ${r._count.users} utilisateur(s)`
    )
  }
  console.log('═══════════════════════════════════════════════════════')
  console.log('✅ SEED TERMINÉ AVEC SUCCÈS')
  console.log('═══════════════════════════════════════════════════════\n')
}
main()
  .catch((e) => {
    console.error('❌ Erreur seed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })