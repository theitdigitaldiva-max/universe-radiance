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

create extension if not exists "uuid-ossp";

alter table public.categories add column if not exists is_featured boolean not null default false;

create index if not exists categories_featured_idx
  on public.categories(is_featured)
  where archived_at is null and is_featured = true;

-- categories.image_url stays the live pointer. This table records every photo
-- ever used so a replaced one can be restored instead of lost.
create table if not exists public.category_images (
  id uuid primary key default uuid_generate_v4(),
  category_id uuid not null references public.categories(id) on delete cascade,
  url text not null,
  is_current boolean not null default false,
  sort_order int not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists category_images_category_idx
  on public.category_images(category_id, sort_order);
create index if not exists category_images_archived_idx
  on public.category_images(archived_at) where archived_at is not null;

alter table public.category_images enable row level security;

drop policy if exists "category images public read" on public.category_images;
create policy "category images public read" on public.category_images
  for select using (
    public.is_signed_in() or (
      archived_at is null and exists (
        select 1 from public.categories c
        where c.id = category_images.category_id and c.archived_at is null
      )
    )
  );

drop policy if exists "category images admin all" on public.category_images;
create policy "category images admin all" on public.category_images for all to authenticated
  using (public.is_signed_in()) with check (public.is_signed_in());

insert into public.category_images (category_id, url, is_current, sort_order)
select c.id, c.image_url, true, 0
from public.categories c
where c.image_url is not null and c.archived_at is null
  and not exists (
    select 1 from public.category_images ci
    where ci.category_id = c.id and ci.is_current = true
  );

grant usage on schema public to anon, authenticated;
grant select on public.category_images to anon, authenticated;
grant insert, update on public.category_images to authenticated;
grant all on public.category_images to service_role;

revoke delete on public.category_images from anon, authenticated;

drop trigger if exists category_images_touch on public.category_images;
create trigger category_images_touch before update on public.category_images
  for each row execute function public.touch_updated_at();

commit;
