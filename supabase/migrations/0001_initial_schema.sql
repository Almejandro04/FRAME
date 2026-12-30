-- ============================================================================
-- FRAME · 0001_initial_schema.sql
-- Esquema inicial previsto para Supabase (PostgreSQL).
--
-- IMPORTANTE: este prototipo NO aplica esta migración ni se conecta a ninguna
-- base de datos. El archivo queda como base revisable para la fase del estudio
-- de curación, cuando existan un proyecto y credenciales propios.
--
-- Modelo:
--   auth.users 1──N exhibitions 1──N rooms 1──N exhibition_artworks
--                        └──────────N exhibition_snapshots (inmutables)
--
-- Reglas de seguridad:
--   · Cada curador solo ve y edita sus propias exposiciones.
--   · Mientras una exposición es borrador (published_at is null) el dueño
--     puede crear, editar y borrar sus salas y obras.
--   · Publicar no es un UPDATE directo: se hace con la función
--     frame_publish_exhibition(), que congela el contenido en una instantánea
--     (exhibition_snapshots) y marca la exposición como publicada.
--   · El público (rol anon) solo puede leer instantáneas cuya exposición
--     siga publicada (status = 'published' y published_at no nulo).
--   · Las instantáneas no tienen políticas de INSERT/UPDATE/DELETE: solo la
--     función de publicación (SECURITY DEFINER) puede crearlas.
--   · Devolver una exposición a borrador (frame_reopen_exhibition) la oculta
--     al público sin borrar sus instantáneas anteriores.
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1. Utilidades
-- ----------------------------------------------------------------------------

-- Mantiene updated_at al día en las tablas que lo tienen.
create or replace function public.frame_touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. Tablas
-- ----------------------------------------------------------------------------

create table if not exists public.exhibitions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  slug text not null
    check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug) <= 80),
  title text not null
    check (char_length(btrim(title)) between 1 and 160),
  subtitle text not null default ''
    check (char_length(subtitle) <= 280),
  style text not null default 'terracotta'
    check (style in ('terracotta')),
  edition text not null default ''
    check (char_length(edition) <= 80),
  status text not null default 'draft'
    check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint exhibitions_owner_slug_key unique (owner_id, slug),
  constraint exhibitions_publication_consistency
    check (
      (status = 'draft' and published_at is null)
      or (status = 'published' and published_at is not null)
    )
);

comment on table public.exhibitions is
  'Exposiciones del curador. Solo visibles para su dueño; el público lee instantáneas publicadas.';

-- Un slug público solo puede pertenecer a una exposición publicada a la vez.
create unique index if not exists exhibitions_published_slug_key
  on public.exhibitions (slug)
  where status = 'published';

create index if not exists exhibitions_owner_idx
  on public.exhibitions (owner_id);

create trigger exhibitions_touch_updated_at
  before update on public.exhibitions
  for each row execute function public.frame_touch_updated_at();

-- ----------------------------------------------------------------------------

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  exhibition_id uuid not null references public.exhibitions (id) on delete cascade,
  position integer not null default 0 check (position >= 0),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  style text not null default 'terracotta' check (style in ('terracotta')),
  notes text not null default '' check (char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Permite que exhibition_artworks exija que la sala y la obra pertenezcan
  -- a la misma exposición mediante una clave foránea compuesta.
  constraint rooms_id_exhibition_key unique (id, exhibition_id)
);

comment on table public.rooms is
  'Salas de una exposición. Su orden (position) define el recorrido.';

create index if not exists rooms_exhibition_position_idx
  on public.rooms (exhibition_id, position);

create trigger rooms_touch_updated_at
  before update on public.rooms
  for each row execute function public.frame_touch_updated_at();

-- ----------------------------------------------------------------------------

create table if not exists public.exhibition_artworks (
  id uuid primary key default gen_random_uuid(),
  exhibition_id uuid not null references public.exhibitions (id) on delete cascade,
  room_id uuid not null,
  position integer not null default 0 check (position >= 0),
  provider text not null check (provider in ('met', 'artic')),
  provider_work_id text not null check (char_length(btrim(provider_work_id)) > 0),
  title text not null check (char_length(btrim(title)) > 0),
  artist text not null default '',
  date_label text not null default '',
  medium text not null default '',
  dimensions text not null default '',
  credit_line text not null default '',
  accession_number text not null default '',
  image_url text not null check (image_url ~ '^https://'),
  source_url text not null check (source_url ~ '^https://'),
  image_width integer check (image_width > 0),
  image_height integer check (image_height > 0),
  public_domain boolean not null default true,
  created_at timestamptz not null default now(),
  constraint exhibition_artworks_room_fkey
    foreign key (room_id, exhibition_id)
    references public.rooms (id, exhibition_id)
    on delete cascade,
  -- FRAME solo admite obras en dominio público.
  constraint exhibition_artworks_public_domain_only check (public_domain = true),
  constraint exhibition_artworks_provider_work_key
    unique (exhibition_id, provider, provider_work_id)
);

comment on table public.exhibition_artworks is
  'Obras en dominio público colocadas en las salas de una exposición, con su orden y créditos.';

create index if not exists exhibition_artworks_room_position_idx
  on public.exhibition_artworks (room_id, position);

create index if not exists exhibition_artworks_exhibition_idx
  on public.exhibition_artworks (exhibition_id);

-- ----------------------------------------------------------------------------

create table if not exists public.exhibition_snapshots (
  id uuid primary key default gen_random_uuid(),
  exhibition_id uuid not null references public.exhibitions (id) on delete cascade,
  version integer not null check (version > 0),
  published_at timestamptz not null default now(),
  published_by uuid references auth.users (id) on delete set null,
  -- Copia congelada: exposición, salas y obras ordenadas.
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  constraint exhibition_snapshots_version_key unique (exhibition_id, version)
);

comment on table public.exhibition_snapshots is
  'Instantáneas inmutables de exposiciones publicadas. Única fuente de lectura pública.';

create index if not exists exhibition_snapshots_exhibition_published_idx
  on public.exhibition_snapshots (exhibition_id, published_at desc);

-- ----------------------------------------------------------------------------
-- 3. Funciones auxiliares para RLS
--
-- Son SECURITY DEFINER para consultar exhibitions sin quedar atrapadas en sus
-- propias políticas. No aceptan texto libre: solo identificadores uuid.
-- ----------------------------------------------------------------------------

create or replace function public.frame_is_exhibition_owner(p_exhibition_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.exhibitions e
    where e.id = p_exhibition_id
      and e.owner_id = (select auth.uid())
  );
$$;

create or replace function public.frame_is_editable_draft(p_exhibition_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.exhibitions e
    where e.id = p_exhibition_id
      and e.owner_id = (select auth.uid())
      and e.status = 'draft'
      and e.published_at is null
  );
$$;

create or replace function public.frame_exhibition_is_published(p_exhibition_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.exhibitions e
    where e.id = p_exhibition_id
      and e.status = 'published'
      and e.published_at is not null
  );
$$;

revoke all on function public.frame_is_exhibition_owner(uuid) from public;
revoke all on function public.frame_is_editable_draft(uuid) from public;
revoke all on function public.frame_exhibition_is_published(uuid) from public;

grant execute on function public.frame_is_exhibition_owner(uuid) to authenticated;
grant execute on function public.frame_is_editable_draft(uuid) to authenticated;
grant execute on function public.frame_exhibition_is_published(uuid) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4. Publicación y vuelta a borrador (RPC)
-- ----------------------------------------------------------------------------

-- Publica una exposición propia en borrador: valida, congela el contenido en
-- una nueva instantánea y marca la exposición como publicada. Todo en una
-- transacción. Devuelve el id de la instantánea creada.
create or replace function public.frame_publish_exhibition(p_exhibition_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid := (select auth.uid());
  v_exhibition public.exhibitions%rowtype;
  v_version integer;
  v_snapshot_id uuid;
  v_payload jsonb;
begin
  if v_owner is null then
    raise exception 'frame: se requiere una sesión autenticada' using errcode = '28000';
  end if;

  -- Bloquea la fila para serializar publicaciones concurrentes.
  select e.*
    into v_exhibition
    from public.exhibitions e
   where e.id = p_exhibition_id
     and e.owner_id = v_owner
   for update;

  if not found then
    raise exception 'frame: exposición no encontrada o sin permiso' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.rooms r where r.exhibition_id = v_exhibition.id
  ) then
    raise exception 'frame: la exposición necesita al menos una sala' using errcode = '23514';
  end if;

  if not exists (
    select 1
      from public.exhibition_artworks a
     where a.exhibition_id = v_exhibition.id
  ) then
    raise exception 'frame: la exposición necesita al menos una obra' using errcode = '23514';
  end if;

  select coalesce(max(s.version), 0) + 1
    into v_version
    from public.exhibition_snapshots s
   where s.exhibition_id = v_exhibition.id;

  select jsonb_build_object(
    'format', 1,
    'exhibition', jsonb_build_object(
      'id', v_exhibition.id,
      'slug', v_exhibition.slug,
      'title', v_exhibition.title,
      'subtitle', v_exhibition.subtitle,
      'style', v_exhibition.style,
      'edition', v_exhibition.edition
    ),
    'rooms', coalesce((
      select jsonb_agg(
               jsonb_build_object(
                 'id', r.id,
                 'position', r.position,
                 'name', r.name,
                 'style', r.style,
                 'notes', r.notes
               )
               order by r.position, r.id
             )
        from public.rooms r
       where r.exhibition_id = v_exhibition.id
    ), '[]'::jsonb),
    'artworks', coalesce((
      select jsonb_agg(
               jsonb_build_object(
                 'room_id', a.room_id,
                 'room_position', r.position,
                 'position', a.position,
                 'provider', a.provider,
                 'provider_work_id', a.provider_work_id,
                 'title', a.title,
                 'artist', a.artist,
                 'date', a.date_label,
                 'medium', a.medium,
                 'dimensions', a.dimensions,
                 'credit_line', a.credit_line,
                 'accession_number', a.accession_number,
                 'image_url', a.image_url,
                 'source_url', a.source_url,
                 'image_width', a.image_width,
                 'image_height', a.image_height,
                 'public_domain', a.public_domain
               )
               order by r.position, a.position, a.id
             )
        from public.exhibition_artworks a
        join public.rooms r
          on r.id = a.room_id
         and r.exhibition_id = a.exhibition_id
       where a.exhibition_id = v_exhibition.id
    ), '[]'::jsonb)
  )
  into v_payload;

  insert into public.exhibition_snapshots (exhibition_id, version, published_by, payload)
  values (v_exhibition.id, v_version, v_owner, v_payload)
  returning id into v_snapshot_id;

  update public.exhibitions
     set status = 'published',
         published_at = now()
   where id = v_exhibition.id;

  return v_snapshot_id;
end;
$$;

-- Devuelve una exposición publicada propia al estado de borrador para seguir
-- editándola. Las instantáneas anteriores se conservan, pero dejan de ser
-- legibles públicamente mientras la exposición no esté publicada.
create or replace function public.frame_reopen_exhibition(p_exhibition_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid := (select auth.uid());
begin
  if v_owner is null then
    raise exception 'frame: se requiere una sesión autenticada' using errcode = '28000';
  end if;

  update public.exhibitions e
     set status = 'draft',
         published_at = null
   where e.id = p_exhibition_id
     and e.owner_id = v_owner
     and e.status = 'published';

  if not found then
    raise exception 'frame: solo se puede devolver a borrador una exposición publicada propia'
      using errcode = '42501';
  end if;
end;
$$;

revoke all on function public.frame_publish_exhibition(uuid) from public;
revoke all on function public.frame_reopen_exhibition(uuid) from public;
grant execute on function public.frame_publish_exhibition(uuid) to authenticated;
grant execute on function public.frame_reopen_exhibition(uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- 5. Row Level Security
-- ----------------------------------------------------------------------------

alter table public.exhibitions enable row level security;
alter table public.rooms enable row level security;
alter table public.exhibition_artworks enable row level security;
alter table public.exhibition_snapshots enable row level security;

-- 5.1 exhibitions: el dueño lee siempre lo suyo; solo edita o borra borradores.

create policy exhibitions_select_owner
  on public.exhibitions
  for select
  to authenticated
  using (owner_id = (select auth.uid()));

create policy exhibitions_insert_owner_draft
  on public.exhibitions
  for insert
  to authenticated
  with check (
    owner_id = (select auth.uid())
    and status = 'draft'
    and published_at is null
  );

create policy exhibitions_update_owner_draft
  on public.exhibitions
  for update
  to authenticated
  using (
    owner_id = (select auth.uid())
    and status = 'draft'
    and published_at is null
  )
  with check (
    owner_id = (select auth.uid())
    and status = 'draft'
    and published_at is null
  );

create policy exhibitions_delete_owner_draft
  on public.exhibitions
  for delete
  to authenticated
  using (
    owner_id = (select auth.uid())
    and status = 'draft'
    and published_at is null
  );

-- 5.2 rooms: el dueño lee las de sus exposiciones; solo modifica en borrador.

create policy rooms_select_owner
  on public.rooms
  for select
  to authenticated
  using (public.frame_is_exhibition_owner(exhibition_id));

create policy rooms_insert_owner_draft
  on public.rooms
  for insert
  to authenticated
  with check (public.frame_is_editable_draft(exhibition_id));

create policy rooms_update_owner_draft
  on public.rooms
  for update
  to authenticated
  using (public.frame_is_editable_draft(exhibition_id))
  with check (public.frame_is_editable_draft(exhibition_id));

create policy rooms_delete_owner_draft
  on public.rooms
  for delete
  to authenticated
  using (public.frame_is_editable_draft(exhibition_id));

-- 5.3 exhibition_artworks: mismas reglas, siempre dentro de una sala propia.

create policy exhibition_artworks_select_owner
  on public.exhibition_artworks
  for select
  to authenticated
  using (public.frame_is_exhibition_owner(exhibition_id));

create policy exhibition_artworks_insert_owner_draft
  on public.exhibition_artworks
  for insert
  to authenticated
  with check (public.frame_is_editable_draft(exhibition_id));

create policy exhibition_artworks_update_owner_draft
  on public.exhibition_artworks
  for update
  to authenticated
  using (public.frame_is_editable_draft(exhibition_id))
  with check (public.frame_is_editable_draft(exhibition_id));

create policy exhibition_artworks_delete_owner_draft
  on public.exhibition_artworks
  for delete
  to authenticated
  using (public.frame_is_editable_draft(exhibition_id));

-- 5.4 exhibition_snapshots: lectura pública solo de exposiciones publicadas,
--     lectura del dueño para sus propias exposiciones. Sin escritura directa:
--     las instantáneas solo nacen dentro de frame_publish_exhibition().

create policy exhibition_snapshots_select_public
  on public.exhibition_snapshots
  for select
  to anon, authenticated
  using (public.frame_exhibition_is_published(exhibition_id));

create policy exhibition_snapshots_select_owner
  on public.exhibition_snapshots
  for select
  to authenticated
  using (public.frame_is_exhibition_owner(exhibition_id));

-- ----------------------------------------------------------------------------
-- 6. Privilegios de tabla
--
-- RLS es la barrera principal; además se conceden solo los privilegios
-- necesarios. Las escrituras en instantáneas no se conceden a ningún rol de
-- cliente (solo la función SECURITY DEFINER puede insertarlas).
-- ----------------------------------------------------------------------------

revoke all on table
  public.exhibitions,
  public.rooms,
  public.exhibition_artworks,
  public.exhibition_snapshots
from anon, authenticated;

grant select, insert, update, delete on table
  public.exhibitions,
  public.rooms,
  public.exhibition_artworks
to authenticated;

grant select on table public.exhibition_snapshots to anon, authenticated;

commit;
