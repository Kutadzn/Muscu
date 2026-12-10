-- Durcissement de la sauvegarde en ligne (a jouer APRES schema.sql).
--
-- A coller une fois dans Supabase : SQL Editor > New query > Run.
-- Relancable sans danger. Ne supprime aucune donnee.

-- 1. Aucun droit pour les visiteurs non connectes, explicitement.
--    (Les projets Supabase donnent parfois des droits par defaut au role anon.)
revoke all on public.snapshots from anon;
revoke all on public.snapshot_history from anon;
revoke all on public.snapshots from public;
revoke all on public.snapshot_history from public;

-- 2. Les utilisateurs connectes ne peuvent ni supprimer ni vider leurs
--    sauvegardes depuis l'app (elle n'en a pas besoin) : un jeton vole ne
--    permet pas d'effacer le compte d'un coup. L'historique reste en lecture.
revoke delete, truncate, references, trigger on public.snapshots from authenticated;
revoke insert, update, delete, truncate, references, trigger on public.snapshot_history from authenticated;
grant select, insert, update on public.snapshots to authenticated;
grant select on public.snapshot_history to authenticated;

-- 3. Garde-fous sur le contenu : sections connues (Etirements retire de
--    l'app), taille bornee, identifiant d'appareil court. NOT VALID : les
--    anciennes lignes ne sont pas re-verifiees, seules les ecritures futures.
alter table public.snapshots drop constraint if exists snapshots_section_check;
alter table public.snapshots drop constraint if exists snapshots_section_connue;
alter table public.snapshots
  add constraint snapshots_section_connue check (section in ('muscu', 'sante')) not valid;

alter table public.snapshots drop constraint if exists snapshots_payload_borne;
alter table public.snapshots
  add constraint snapshots_payload_borne
  check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 20 * 1024 * 1024) not valid;

alter table public.snapshots drop constraint if exists snapshots_device_id_court;
alter table public.snapshots
  add constraint snapshots_device_id_court check (char_length(device_id) between 1 and 64) not valid;

alter table public.snapshots drop constraint if exists snapshots_schema_version_plausible;
alter table public.snapshots
  add constraint snapshots_schema_version_plausible check (schema_version between 1 and 1000) not valid;

-- 4. Une ligne ne change jamais de proprietaire ni de section.
create or replace function public.snapshots_identite_figee()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.user_id is distinct from old.user_id or new.section is distinct from old.section then
    raise exception 'Le proprietaire et la section d''une sauvegarde ne changent pas.';
  end if;
  return new;
end;
$$;

drop trigger if exists snapshots_identite_figee on public.snapshots;
create trigger snapshots_identite_figee
  before update on public.snapshots
  for each row execute function public.snapshots_identite_figee();

-- 5. Fonctions : chemin de recherche fige (pas de detournement par un objet
--    homonyme), et personne ne les appelle directement.
alter function public.snapshots_before_insert() set search_path = '';
alter function public.snapshots_before_update() set search_path = public;
revoke execute on function public.snapshots_before_insert() from public, anon, authenticated;
revoke execute on function public.snapshots_before_update() from public, anon, authenticated;
revoke execute on function public.snapshots_identite_figee() from public, anon, authenticated;
