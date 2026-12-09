// test-keys.js
import crypto from 'crypto';
import fs from 'fs';

try {
  const priv = fs.readFileSync('./src/keys/ed25519_private.pem', 'utf8');
  const pub = fs.readFileSync('./src/keys/ed25519_public.pem', 'utf8');

  const privateKey = crypto.createPrivateKey({ key: priv, format: 'pem', type: 'pkcs8' });
  const publicKey = crypto.createPublicKey({ key: pub, format: 'pem', type: 'spki' });

  const message = "test-verification";
  const signature = crypto.sign(null, Buffer.from(message), privateKey).toString('base64');
  const isValid = crypto.verify(null, Buffer.from(message), publicKey, Buffer.from(signature, 'base64'));

  console.log("Keys match?", isValid ? "✅ OUI, mifanaraka ny clé" : "❌ NON, tsy mifanaraka ny clé!");
} catch (err) {
  console.error("Erreur:", err.message);
}