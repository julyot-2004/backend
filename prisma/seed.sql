USE attestation_db;
INSERT INTO permissions (id, name, label, category, createdAt)
VALUES
  ('perm-1', 'user:read', 'Voir les utilisateurs', 'user', NOW()),
  ('perm-2', 'user:create', 'Créer un utilisateur', 'user', NOW()),
  ('perm-3', 'user:update', 'Modifier un utilisateur', 'user', NOW()),
  ('perm-4', 'user:delete', 'Supprimer un utilisateur', 'user', NOW()),
  ('perm-5', 'student:read', 'Voir les étudiants', 'student', NOW()),
  ('perm-6', 'student:create', 'Créer un étudiant', 'student', NOW()),
  ('perm-7', 'attestation:read', 'Voir les attestations', 'attestation', NOW()),
  ('perm-8', 'attestation:create', 'Créer une attestation', 'attestation', NOW())

ON DUPLICATE KEY UPDATE label = VALUES(label);
INSERT INTO roles (id, name, label, description, isSystem, createdAt, updatedAt)
VALUES
  ('role-super-admin', 'SUPER_ADMIN', 'Super Administrateur', 'Gestion globale', 1, NOW(), NOW()),
  ('role-admin', 'ADMIN', 'Administrateur', 'Gestion étudiants/attestations', 1, NOW(), NOW()),
  ('role-verifier', 'VERIFIER', 'Agent de vérification', 'Vérification', 1, NOW(), NOW())
ON DUPLICATE KEY UPDATE label = VALUES(label);
INSERT INTO templates (id, name, slug, description, primaryColor, accentColor, secondaryColor, isDefault, isActive, createdAt, updatedAt)
VALUES
  ('tpl-classique', 'Classique', 'classique', 'Cadre triple navy & or', '#0f2c5c', '#c9a227', '#8b1a1a', 1, 1, NOW(), NOW()),
  ('tpl-moderne', 'Moderne', 'moderne', 'Design épuré — bleu', '#0f172a', '#3b82f6', '#8b5cf6', 0, 1, NOW(), NOW()),
  ('tpl-emeraude', 'Émeraude', 'emeraude', 'Palette verte', '#065f46', '#10b981', '#84cc16', 0, 1, NOW(), NOW()),
  ('tpl-bordeaux', 'Bordeaux', 'bordeaux', 'Rouge profond', '#7f1d1d', '#f59e0b', '#0f2c5c', 0, 1, NOW(), NOW())
ON DUPLICATE KEY UPDATE name = VALUES(name);