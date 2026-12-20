create or replace function public.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  if new.id <> old.id or new.email <> old.email then
    raise exception 'This profile field cannot be changed' using errcode = '42501';
  end if;

  if new.role <> old.role and coalesce(current_setting('app.allow_role_change', true), '') <> 'on' then
    raise exception 'Roles cannot be changed' using errcode = '42501';
  end if;

  if new.is_active <> old.is_active then
    if not public.is_superhost() then
      raise exception 'Only the Superhost can change account status' using errcode = '42501';
    end if;
    if old.role = 'superhost' then
      raise exception 'The Superhost account cannot be deactivated' using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

create function public.add_cohost(p_email text)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  target public.profiles%rowtype;
begin
  if not public.is_superhost() then
    raise exception 'Only the Superhost can add co-hosts.' using errcode = '42501';
  end if;

  select * into target from public.profiles where lower(email) = lower(btrim(coalesce(p_email, '')));
  if not found then
    raise exception 'No account uses that email yet. Ask them to sign in with Google once, then try again.'
      using errcode = '22023';
  end if;

  if target.role = 'superhost' then
    raise exception 'That account is the Superhost.' using errcode = '22023';
  end if;

  if target.role = 'co_host' then
    raise exception 'That account is already a co-host.' using errcode = '22023';
  end if;

  perform set_config('app.allow_role_change', 'on', true);
  update public.profiles set role = 'co_host', is_active = true where id = target.id returning * into target;
  perform set_config('app.allow_role_change', 'off', true);

  return target;
end;
$$;

create function public.remove_cohost(p_profile_id uuid)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  target public.profiles%rowtype;
begin
  if not public.is_superhost() then
    raise exception 'Only the Superhost can remove co-hosts.' using errcode = '42501';
  end if;

  select * into target from public.profiles where id = p_profile_id;
  if not found or target.role <> 'co_host' then
    raise exception 'Co-host not found.' using errcode = '22023';
  end if;

  perform set_config('app.allow_role_change', 'on', true);
  update public.profiles set role = 'guest' where id = target.id returning * into target;
  perform set_config('app.allow_role_change', 'off', true);

  return target;
end;
$$;

revoke all on function public.add_cohost(text) from public, anon;
revoke all on function public.remove_cohost(uuid) from public, anon;
grant execute on function public.add_cohost(text) to authenticated;
grant execute on function public.remove_cohost(uuid) to authenticated;
