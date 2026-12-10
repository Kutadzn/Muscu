-- Sauvegarde en ligne de Muscu.
--
-- A coller une fois dans Supabase : SQL Editor > New query > Run.
-- Le script peut etre relance sans danger (il ne recree que ce qui manque).
-- Ensuite, jouer supabase/hardening.sql (droits resserres, garde-fous).
--
-- Une ligne par section (muscu, sante) et par utilisateur, qui
-- contient la photo complete de la section. Chaque ligne n'est visible et
-- modifiable que par son proprietaire (Row Level Security).

create table if not exists public.snapshots (
  user_id        uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  section        text        not null check (section in ('muscu', 'sante')),
  schema_version integer     not null,
  payload        jsonb       not null,
  device_id      text        not null,
  updated_at     timestamptz not null default now(),
  primary key (user_id, section)
);

alter table public.snapshots enable row level security;

-- Droits de base pour les utilisateurs connectes (les projets recents ne les
-- donnent plus d'office). Les regles ci-dessous restreignent ensuite chaque
-- ligne a son proprietaire. Les visiteurs anonymes, eux, n'ont aucun droit.
grant select, insert, update on public.snapshots to authenticated;

drop policy if exists "snapshots: proprietaire seulement" on public.snapshots;
create policy "snapshots: proprietaire seulement"
  on public.snapshots
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Filet de securite : les 20 versions precedentes de chaque section.
-- Quand deux appareils ne sont pas d'accord, la version ecartee atterrit ici.
create table if not exists public.snapshot_history (
  id             bigint generated always as identity primary key,
  user_id        uuid        not null references auth.users (id) on delete cascade,
  section        text        not null,
  schema_version integer     not null,
  payload        jsonb       not null,
  device_id      text        not null,
  saved_at       timestamptz not null
);

create index if not exists snapshot_history_user_section
  on public.snapshot_history (user_id, section, saved_at desc);

alter table public.snapshot_history enable row level security;

grant select on public.snapshot_history to authenticated;

drop policy if exists "historique: lecture par le proprietaire" on public.snapshot_history;
create policy "historique: lecture par le proprietaire"
  on public.snapshot_history
  for select
  to authenticated
  using (auth.uid() = user_id);

-- Avant chaque mise a jour : horodatage serveur, et archivage de l'ancienne version.
create or replace function public.snapshots_before_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at := now();
  insert into public.snapshot_history (user_id, section, schema_version, payload, device_id, saved_at)
  values (old.user_id, old.section, old.schema_version, old.payload, old.device_id, old.updated_at);

  delete from public.snapshot_history
  where user_id = old.user_id
    and section = old.section
    and id not in (
      select id from public.snapshot_history
      where user_id = old.user_id and section = old.section
      order by saved_at desc
      limit 20
    );
  return new;
end;
$$;

drop trigger if exists snapshots_before_update on public.snapshots;
create trigger snapshots_before_update
  before update on public.snapshots
  for each row execute function public.snapshots_before_update();

-- L'horodatage vient toujours du serveur, meme a la creation.
create or replace function public.snapshots_before_insert()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists snapshots_before_insert on public.snapshots;
create trigger snapshots_before_insert
  before insert on public.snapshots
  for each row execute function public.snapshots_before_insert();
