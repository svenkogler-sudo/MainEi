-- Run once in a new, dedicated Supabase project as its SQL editor owner.
-- No public table access. Only the two explicitly allowed Auth user IDs can use the RPCs.
begin;
create schema if not exists mainei_private;
revoke all on schema mainei_private from public, anon, authenticated;
create table if not exists mainei_private.members (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table if not exists mainei_private.hof (
  id integer primary key check (id=1),
  revision bigint not null default 0 check (revision>=0),
  data jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);
insert into mainei_private.hof(id) values (1) on conflict do nothing;
alter table mainei_private.members enable row level security;
alter table mainei_private.hof enable row level security;
revoke all on all tables in schema mainei_private from public, anon, authenticated;
create or replace function public.mainei_read() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare h mainei_private.hof%rowtype;
begin
  if auth.uid() is null or not exists(select 1 from mainei_private.members where user_id=auth.uid()) then
    raise exception 'Kein Hofzugriff' using errcode='42501';
  end if;
  select * into strict h from mainei_private.hof where id=1;
  return jsonb_build_object('revision',h.revision,'data',h.data,'updated_at',h.updated_at);
end; $$;
create or replace function public.mainei_write(expected_revision bigint, next_data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare h mainei_private.hof%rowtype; k text;
begin
  if auth.uid() is null or not exists(select 1 from mainei_private.members where user_id=auth.uid()) then
    raise exception 'Kein Hofzugriff' using errcode='42501';
  end if;
  if next_data is null or jsonb_typeof(next_data) is distinct from 'object' or octet_length(next_data::text)>8388608 then
    raise exception 'Ungültige oder zu große Hofdaten' using errcode='22023';
  end if;
  foreach k in array array['stalls','animals','cash','customers','eggs','moves','health','feed','orders','subs','docs','profile'] loop
    if jsonb_typeof(next_data->k) is distinct from 'array' then
      raise exception 'Ungültige Hofdaten: %',k using errcode='22023';
    end if;
  end loop;
  update mainei_private.hof set revision=revision+1,data=next_data,updated_at=now(),updated_by=auth.uid()
    where id=1 and revision=expected_revision returning * into h;
  if not found then return jsonb_build_object('conflict',true); end if;
  return jsonb_build_object('revision',h.revision,'updated_at',h.updated_at);
end; $$;
revoke all on function public.mainei_read() from public, anon, authenticated;
revoke all on function public.mainei_write(bigint,jsonb) from public, anon, authenticated;
grant execute on function public.mainei_read() to authenticated;
grant execute on function public.mainei_write(bigint,jsonb) to authenticated;
commit;
