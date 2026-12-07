import app from './app.js'
import { env } from './config/env.js'
import { testConnection, prisma } from './config/database.js'
import { loadKeys } from './services/crypto.service.js'

async function start() {
  console.log(':Démarrage du serveur...\n')

  const dbOk = await testConnection()
  if (!dbOk) {
    console.error('❌ Impossible de se connecter à la base de données')
    process.exit(1)
  }

  const keysOk = loadKeys()
  if (!keysOk) {
    console.warn('⚠️  Clés Ed25519 non chargées — la signature échouera')
  } 

  const server = app.listen(env.port, () => {
    console.log(`Serveur démarré`)
    console.log(`   URL:      ${env.baseUrl}`)
    console.log(`   API:      ${env.baseUrl}${env.apiPrefix}`)
    console.log(`   Health:   ${env.baseUrl}/health`)
    console.log(`   Env:      ${env.nodeEnv}`)
    console.log('')
  })

  const shutdown = async (signal) => {
    console.log(`\n⚠️  Signal reçu: ${signal}`)
    console.log('   Arrêt en cours...')
    server.close(async () => {
      await prisma.$disconnect()
      console.log('Serveur arrêté proprement\n')
      process.exit(0)
    })
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'))
  process.on('SIGINT', () => shutdown('SIGINT'))
}

start().catch((err) => {
  console.error('Erreur fatale:', err)
  process.exit(1)
})