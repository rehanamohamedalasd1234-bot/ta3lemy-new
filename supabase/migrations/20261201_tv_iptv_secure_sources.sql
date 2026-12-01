-- Private Xtream sources and HLS stream mappings. Credentials are stored in Supabase Vault,
-- while public TV rows contain only metadata and an opaque proxy URL.
create table if not exists public.tv_iptv_sources (
  id uuid primary key default gen_random_uuid(),
  label text not null check (char_length(btrim(label)) between 1 and 80),
  secret_id uuid not null unique,
  created_by uuid not null references auth.users(id) on delete cascade,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tv_iptv_streams (
  channel_id uuid primary key references public.tv_channels(id) on delete cascade,
  source_id uuid not null references public.tv_iptv_sources(id) on delete cascade,
  stream_id text not null check (stream_id ~ '^[A-Za-z0-9_-]{1,80}$'),
  created_at timestamptz not null default now()
);

create index if not exists tv_iptv_streams_source_idx
  on public.tv_iptv_streams (source_id, channel_id);

alter table public.tv_iptv_sources enable row level security;
alter table public.tv_iptv_streams enable row level security;
revoke all on table public.tv_iptv_sources from public, anon, authenticated;
revoke all on table public.tv_iptv_streams from public, anon, authenticated;
grant all on table public.tv_iptv_sources to service_role;
grant all on table public.tv_iptv_streams to service_role;

create or replace function public.tv_iptv_store_secret(p_secret text, p_secret_id uuid default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  stored_id uuid;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Unauthorized' using errcode = '42501';
  end if;
  if p_secret is null or char_length(p_secret) < 1 or char_length(p_secret) > 12000 then
    raise exception 'Invalid IPTV secret' using errcode = '22023';
  end if;
  if p_secret_id is null then
    stored_id := vault.create_secret(p_secret, 'tv-iptv-' || gen_random_uuid()::text, 'Encrypted credentials for an owner-managed IPTV source');
  else
    perform vault.update_secret(p_secret_id, p_secret, null, null);
    stored_id := p_secret_id;
  end if;
  return stored_id;
end;
$$;

create or replace function public.tv_iptv_get_secret(p_secret_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  secret_value text;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Unauthorized' using errcode = '42501';
  end if;
  select decrypted_secret into secret_value
  from vault.decrypted_secrets
  where id = p_secret_id;
  return secret_value;
end;
$$;

create or replace function public.tv_iptv_delete_secret(p_secret_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  deleted boolean := false;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Unauthorized' using errcode = '42501';
  end if;
  delete from vault.secrets where id = p_secret_id returning true into deleted;
  return coalesce(deleted, false);
end;
$$;

create or replace function public.tv_iptv_delete_source(
  p_source_id uuid,
  p_owner_id uuid,
  p_extra_channel_ids uuid[] default '{}'::uuid[]
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  stored_secret uuid;
  removed_channels integer := 0;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Unauthorized' using errcode = '42501';
  end if;
  select secret_id into stored_secret
  from public.tv_iptv_sources
  where id = p_source_id and created_by = p_owner_id
  for update;
  if not found then
    return jsonb_build_object('deleted', false, 'channels_removed', 0);
  end if;
  delete from public.tv_channels as channel
  where channel.id = any(coalesce(p_extra_channel_ids, '{}'::uuid[]))
     or exists (
       select 1 from public.tv_iptv_streams as stream
       where stream.channel_id = channel.id and stream.source_id = p_source_id
     );
  get diagnostics removed_channels = row_count;
  delete from public.tv_iptv_sources
  where id = p_source_id and created_by = p_owner_id;
  if not found then
    raise exception 'IPTV source changed during deletion' using errcode = '40001';
  end if;
  if not public.tv_iptv_delete_secret(stored_secret) then
    raise exception 'IPTV Vault secret was not deleted' using errcode = 'P0002';
  end if;
  return jsonb_build_object('deleted', true, 'channels_removed', removed_channels);
end;
$$;

revoke all on function public.tv_iptv_store_secret(text, uuid) from public, anon, authenticated;
revoke all on function public.tv_iptv_get_secret(uuid) from public, anon, authenticated;
revoke all on function public.tv_iptv_delete_secret(uuid) from public, anon, authenticated;
revoke all on function public.tv_iptv_delete_source(uuid, uuid, uuid[]) from public, anon, authenticated;
grant execute on function public.tv_iptv_store_secret(text, uuid) to service_role;
grant execute on function public.tv_iptv_get_secret(uuid) to service_role;
grant execute on function public.tv_iptv_delete_secret(uuid) to service_role;
grant execute on function public.tv_iptv_delete_source(uuid, uuid, uuid[]) to service_role;

comment on table public.tv_iptv_sources is 'Owner-managed IPTV providers; credentials are referenced from Supabase Vault and never exposed through public channel reads.';
comment on table public.tv_iptv_streams is 'Private mapping from public channel metadata rows to Xtream provider stream IDs.';
comment on function public.tv_iptv_get_secret(uuid) is 'Service-role-only Vault access for the server-side IPTV functions.';
comment on function public.tv_iptv_delete_source(uuid, uuid, uuid[]) is 'Atomically deletes an owner-managed IPTV source, linked channels, and its Vault secret; service-role only.';
