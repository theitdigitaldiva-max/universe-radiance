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

-- "Display on site": master switch per collection. Unticking hides the collection
-- tile on the homepage and its option in the /shop filter list, while the pieces
-- already filed under it stay visible. Defaults to true so every collection that
-- is live today keeps showing.
alter table public.categories
  add column if not exists display_on_site boolean not null default true;

commit;
