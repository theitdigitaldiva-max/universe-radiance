do $$
begin
  if not exists (
    select 1 from public.products
    where id = '8af46f6b-a3d7-4cbc-af07-031046d682d0'
  ) then
    raise exception 'Wrong Supabase project: Universe Radiance product not found';
  end if;
end $$;

begin;

-- A collection's Description is stored today but never rendered anywhere.
-- This switch lets the admin decide, per collection, whether that text shows
-- on the homepage tiles. Defaults to false so the site looks unchanged.
alter table public.categories
  add column if not exists show_description_on_site boolean not null default false;

commit;
