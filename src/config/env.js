// src/config/env.js
import dotenv from 'dotenv';
dotenv.config();

// ---------------------------------------------------------------
// Environnement
// ---------------------------------------------------------------
const nodeEnv = process.env.NODE_ENV || 'development';
const isProd  = nodeEnv === 'production';
const isDev   = nodeEnv === 'development';
const isTest  = nodeEnv === 'test';

// ---------------------------------------------------------------
// Database URL
// - Clever Cloud MySQL add-on expose MYSQL_ADDON_URI
// - Render / Vercel utilisent DATABASE_URL
// - On accepte les deux, avec priorité à DATABASE_URL
// ---------------------------------------------------------------
const databaseUrl =
  process.env.DATABASE_URL || process.env.MYSQL_ADDON_URI || null;

// ---------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------
function parseIntSafe(name, value, defaultValue) {
  if (value === undefined || value === '') return defaultValue;
  const n = parseInt(value, 10);
  if (Number.isNaN(n)) {
    console.warn(`[env] ${name}="${value}" n'est pas un nombre — utilisation de ${defaultValue}`);
    return defaultValue;
  }
  return n;
}

function requireInProd(name, value) {
  if (isProd && !value) {
    throw new Error(`[env] Variable obligatoire manquante en production : ${name}`);
  }
  return value;
}

function requireMinLenInProd(name, value, min) {
  if (isProd && (!value || value.length < min)) {
    throw new Error(
      `[env] ${name} doit faire au moins ${min} caractères en production (actuel: ${value?.length ?? 0})`
    );
  }
  return value;
}

// ---------------------------------------------------------------
// CORS — support multi-origines (séparées par virgule)
// Ex: CORS_ORIGIN="https://app.vercel.app,https://www.mondomaine.com"
// ---------------------------------------------------------------
const corsOriginsRaw = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

if (corsOriginsRaw.length === 0) {
  throw new Error('[env] CORS_ORIGIN ne peut pas être vide');
}

// cors() accepte une string OU un array — on renvoie la forme la plus simple
const corsOrigin = corsOriginsRaw.length === 1 ? corsOriginsRaw[0] : corsOriginsRaw;

// ---------------------------------------------------------------
// JWT secrets — validation stricte en production
// ---------------------------------------------------------------
const accessSecret = requireMinLenInProd(
  'JWT_ACCESS_SECRET',
  process.env.JWT_ACCESS_SECRET,
  32
) || 'dev-access-secret-CHANGE-ME';

const refreshSecret = requireMinLenInProd(
  'JWT_REFRESH_SECRET',
  process.env.JWT_REFRESH_SECRET,
  32
) || 'dev-refresh-secret-CHANGE-ME';

// ---------------------------------------------------------------
// Database — obligatoire en production
// ---------------------------------------------------------------
requireInProd('DATABASE_URL (ou MYSQL_ADDON_URI)', databaseUrl);

// ---------------------------------------------------------------
// Warnings dev
// ---------------------------------------------------------------
if (isDev) {
  if (!process.env.JWT_ACCESS_SECRET)  console.warn('[env] ⚠️  JWT_ACCESS_SECRET: valeur dev utilisée');
  if (!process.env.JWT_REFRESH_SECRET) console.warn('[env] ⚠️  JWT_REFRESH_SECRET: valeur dev utilisée');
  if (!databaseUrl)                    console.warn('[env] ⚠️  DATABASE_URL n\'est pas défini');
  if (!process.env.CORS_ORIGIN)        console.warn('[env] ⚠️  CORS_ORIGIN: http://localhost:5173 utilisé');
}

// ---------------------------------------------------------------
// Export
// ---------------------------------------------------------------
export const env = {
  // Environnement
  nodeEnv,
  isProd,
  isDev,
  isTest,

  // Serveur
  // Render impose PORT, Clever Cloud impose 8080. On lit PORT en priorité.
  port: parseIntSafe('PORT', process.env.PORT, 5000),
  apiPrefix: process.env.API_PREFIX || '/api/v1',
  baseUrl: process.env.BASE_URL || 'http://localhost:5000',
  publicVerifyUrl: process.env.PUBLIC_VERIFY_URL || 'http://localhost:5173/verify',

  // Database
  databaseUrl,

  // Auth
  jwt: {
    accessSecret,
    refreshSecret,
    accessExpires:  process.env.JWT_ACCESS_EXPIRES  || '15m',
    refreshExpires: process.env.JWT_REFRESH_EXPIRES || '7d',
  },
  bcryptRounds: parseIntSafe('BCRYPT_ROUNDS', process.env.BCRYPT_ROUNDS, 12),

  // Signature Ed25519
  ed25519: {
    privateKeyPath: process.env.ED25519_PRIVATE_KEY_PATH || './src/keys/ed25519_private.pem',
    publicKeyPath:  process.env.ED25519_PUBLIC_KEY_PATH  || './src/keys/ed25519_public.pem',
    keyId:          process.env.ED25519_KEY_ID           || 'key-2026-01',
  },

  // Storage (⚠️ voir warning plus bas — éphémère sur Render/Vercel)
  storage: {
    pdf:  process.env.STORAGE_PDF_PATH  || './src/storage/pdf',
    qr:   process.env.STORAGE_QR_PATH   || './src/storage/qrcodes',
    logo: process.env.STORAGE_LOGO_PATH || './src/storage/logos',
  },

  // Rate limit
  rateLimit: {
    windowMs:  parseIntSafe('RATE_LIMIT_WINDOW_MS',      process.env.RATE_LIMIT_WINDOW_MS,      60000),
    max:       parseIntSafe('RATE_LIMIT_MAX',            process.env.RATE_LIMIT_MAX,            100),
    verifyMax: parseIntSafe('VERIFY_RATE_LIMIT_MAX',     process.env.VERIFY_RATE_LIMIT_MAX,     30),
    loginMax:  parseIntSafe('LOGIN_RATE_LIMIT_MAX',      process.env.LOGIN_RATE_LIMIT_MAX,      10),
  },

  // CORS
  corsOrigin,          // string OU array — compatible avec app.js
  corsOrigins: corsOriginsRaw, // toujours array (utile ailleurs)

  // Logs
  log: {
    level: process.env.LOG_LEVEL || (isProd ? 'info' : 'debug'),
    file:  process.env.LOG_FILE  || './logs/app.log',
  },
};

// ---------------------------------------------------------------
// Warnings production (stockage éphémère sur Render)
// ---------------------------------------------------------------
if (isProd) {
  const storageWarnings = [];
  if (!process.env.STORAGE_PDF_PATH)
    storageWarnings.push('STORAGE_PDF_PATH non défini → ./src/storage/pdf (éphémère sur Render)');
  if (!process.env.STORAGE_QR_PATH)
    storageWarnings.push('STORAGE_QR_PATH non défini → ./src/storage/qrcodes (éphémère sur Render)');
  if (!process.env.STORAGE_LOGO_PATH)
    storageWarnings.push('STORAGE_LOGO_PATH non défini → ./src/storage/logos (éphémère sur Render)');

  if (storageWarnings.length > 0) {
    console.warn('\n⚠️  PRODUCTION — STOCKAGE ÉPHÉMÈRE DÉTECTÉ');
    storageWarnings.forEach((w) => console.warn('   • ' + w));
    console.warn('   → Utilisez un Render Disk, S3, ou Cloudinary pour la persistance.\n');
  }
}

export default env;