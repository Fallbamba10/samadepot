-- ============================================================
-- Suivi du stockage utilisé par université (universities.used_storage_mb)
-- ============================================================
-- Corrige deux problèmes :
--   1. schema.sql crée déjà le trigger "trigger_update_storage". L'ancienne
--      version de ce fichier ajoutait un 2e trigger ("trg_submission_storage")
--      sur la même fonction → chaque dépôt était compté deux fois.
--   2. used_storage_mb était un BIGINT alors que file_size_mb a des décimales :
--      les fichiers < 1 Mo étaient arrondis et le total devenait faux.
--
-- Ce script peut être exécuté plusieurs fois sans risque, que l'ancienne
-- version ait été exécutée ou non. Il recalcule le total à partir des dépôts réels.

begin;

-- 1. Supprimer les deux triggers existants (on en recrée un seul plus bas)
drop trigger if exists trigger_update_storage on submissions;
drop trigger if exists trg_submission_storage on submissions;

-- 2. Passer used_storage_mb en décimal.
--    La vue v_university_stats dépend de cette colonne : on la supprime puis
--    on la recrée à l'identique (même définition que schema.sql).
drop view if exists v_university_stats;

alter table universities
  alter column used_storage_mb type numeric(12,2) using used_storage_mb::numeric(12,2);

create view v_university_stats as
select
  uni.id,
  uni.name,
  uni.slug,
  uni.plan,
  uni.used_storage_mb,
  uni.max_storage_gb,
  count(distinct u.id)   filter (where u.role = 'student') as total_students,
  count(distinct u.id)   filter (where u.role = 'teacher') as total_teachers,
  count(distinct ss.id)                                      as total_spaces,
  count(distinct sub.id)                                     as total_submissions,
  count(distinct sub.id) filter (where sub.status = 'received')   as pending_submissions,
  count(distinct sub.id) filter (where sub.status = 'validated')  as validated_submissions,
  count(distinct sub.id) filter (where sub.status = 'graded')     as graded_submissions,
  count(distinct sub.id) filter (where sub.submitted_at >= now() - interval '24 hours') as submissions_today
from universities uni
left join users u              on u.university_id = uni.id
left join submission_spaces ss on ss.university_id = uni.id
left join submissions sub      on sub.university_id = uni.id
group by uni.id, uni.name, uni.slug, uni.plan, uni.used_storage_mb, uni.max_storage_gb;

alter view v_university_stats set (security_invoker = true);

-- 3. Fonction du trigger (security definer : elle doit pouvoir écrire dans
--    universities même quand le dépôt est fait par un étudiant)
create or replace function update_university_storage()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (TG_OP = 'INSERT') then
    update universities
    set used_storage_mb = used_storage_mb + coalesce(NEW.file_size_mb, 0)
    where id = NEW.university_id;

  elsif (TG_OP = 'DELETE') then
    update universities
    set used_storage_mb = greatest(0, used_storage_mb - coalesce(OLD.file_size_mb, 0))
    where id = OLD.university_id;
  end if;

  return null;
end;
$$;

-- 4. Un seul trigger
create trigger trigger_update_storage
after insert or delete on submissions
for each row execute function update_university_storage();

-- 5. Recalculer le total réel de chaque université (efface le double comptage)
update universities uni
set used_storage_mb = coalesce((
  select sum(s.file_size_mb)
  from submissions s
  where s.university_id = uni.id
), 0);

commit;

-- Vérification (doit renvoyer une seule ligne : trigger_update_storage)
-- select tgname from pg_trigger where tgrelid = 'submissions'::regclass and not tgisinternal;
