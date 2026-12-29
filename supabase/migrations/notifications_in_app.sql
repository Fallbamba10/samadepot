-- ============================================================
-- Notifications in-app : aligne la table sur ce que le code utilise
-- (title, body, link, meta, is_read).
--
-- Le schéma initial prévoyait content / channel NOT NULL / read_at :
-- avec lui, chaque insertion du code échouait (silencieusement).
-- Ce script est idempotent : il peut être relancé sans risque, quel
-- que soit l'état actuel de la table.
-- ============================================================

ALTER TABLE notifications ADD COLUMN IF NOT EXISTS title   TEXT;
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS body    TEXT;
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS link    TEXT;
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS meta    JSONB;
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS is_read BOOLEAN NOT NULL DEFAULT FALSE;

DO $$
BEGIN
  -- Anciennes colonnes : elles ne doivent plus bloquer les insertions
  IF EXISTS (SELECT 1 FROM information_schema.columns
             WHERE table_schema = 'public' AND table_name = 'notifications' AND column_name = 'channel') THEN
    ALTER TABLE notifications ALTER COLUMN channel DROP NOT NULL;
    ALTER TABLE notifications ALTER COLUMN channel SET DEFAULT 'in_app';
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns
             WHERE table_schema = 'public' AND table_name = 'notifications' AND column_name = 'content') THEN
    ALTER TABLE notifications ALTER COLUMN content DROP NOT NULL;
    -- Reprendre l'ancien texte dans les nouvelles colonnes
    UPDATE notifications SET body = content WHERE body IS NULL AND content IS NOT NULL;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns
             WHERE table_schema = 'public' AND table_name = 'notifications' AND column_name = 'read_at') THEN
    UPDATE notifications SET is_read = TRUE WHERE read_at IS NOT NULL AND is_read = FALSE;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns
             WHERE table_schema = 'public' AND table_name = 'notifications' AND column_name = 'metadata') THEN
    UPDATE notifications SET meta = metadata WHERE meta IS NULL AND metadata IS NOT NULL;
  END IF;
END $$;

UPDATE notifications SET title = 'Notification' WHERE title IS NULL;
UPDATE notifications SET body  = ''             WHERE body  IS NULL;
ALTER TABLE notifications ALTER COLUMN title SET NOT NULL;
ALTER TABLE notifications ALTER COLUMN body  SET NOT NULL;
ALTER TABLE notifications ALTER COLUMN body  SET DEFAULT '';

-- La page Notifications lit les 50 dernières de l'utilisateur
CREATE INDEX IF NOT EXISTS idx_notifs_user_created ON notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifs_unread       ON notifications(user_id) WHERE is_read = FALSE;
