alter table public.properties
  add column if not exists social_links jsonb not null default '{}'::jsonb;

alter table public.properties
  drop constraint if exists properties_social_links_check;

alter table public.properties
  add constraint properties_social_links_check
  check (jsonb_typeof(social_links) = 'object' and octet_length(social_links::text) <= 2000);
