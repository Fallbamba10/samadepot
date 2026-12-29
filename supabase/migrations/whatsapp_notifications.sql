-- ============================================================
-- Notifications WhatsApp : accord de l'utilisateur
-- ============================================================
-- À exécuter AVANT de déployer le code qui lit ces colonnes.
-- Le numéro est déjà stocké dans users.phone (format international, ex : +221771234567).
-- Aucun message WhatsApp n'est envoyé sans accord explicite (whatsapp_opt_in = true).

alter table users
  add column if not exists whatsapp_opt_in    boolean     not null default false,
  add column if not exists whatsapp_opt_in_at timestamptz;

comment on column users.whatsapp_opt_in is
  'L''utilisateur accepte de recevoir ses notifications SamaDepot sur WhatsApp';
comment on column users.whatsapp_opt_in_at is
  'Date du dernier accord WhatsApp (preuve de consentement)';
