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

-- Per-product control over whether the Affirmation prints on the listing cards.
-- Defaults to true so the pieces that already show a message keep showing it, and
-- any product added later displays its affirmation as soon as one is written.
-- Unticking keeps the text on the product page only.
alter table public.products
  add column if not exists show_affirmation_on_card boolean not null default true;

commit;
