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

-- "Add in post": per-product switches that decide whether the Description and
-- Traditional Symbolism texts also appear on the product card in listings.
-- Both default to false so existing cards keep their current look.
alter table public.products
  add column if not exists show_description_on_card boolean not null default false;

alter table public.products
  add column if not exists show_symbolism_on_card boolean not null default false;

commit;
