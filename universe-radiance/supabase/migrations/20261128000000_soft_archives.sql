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

alter table public.categories add column if not exists archived_at timestamptz;
alter table public.products add column if not exists archived_at timestamptz;
alter table public.products add column if not exists archive_previous_status text;
alter table public.product_images add column if not exists archived_at timestamptz;
alter table public.reviews add column if not exists archived_at timestamptz;
alter table public.testimonials add column if not exists archived_at timestamptz;
alter table public.events add column if not exists archived_at timestamptz;

update public.products
set archived_at = coalesce(archived_at, now()),
    archive_previous_status = coalesce(archive_previous_status, 'active')
where status = 'archived';

create index if not exists categories_archived_idx on public.categories(archived_at) where archived_at is not null;
create index if not exists products_archived_idx on public.products(archived_at) where archived_at is not null;
create index if not exists product_images_archived_idx on public.product_images(archived_at) where archived_at is not null;
create index if not exists reviews_archived_idx on public.reviews(archived_at) where archived_at is not null;
create index if not exists testimonials_archived_idx on public.testimonials(archived_at) where archived_at is not null;
create index if not exists events_archived_idx on public.events(archived_at) where archived_at is not null;

drop policy if exists "categories public read" on public.categories;
create policy "categories public read" on public.categories
  for select using (archived_at is null or public.is_signed_in());

drop policy if exists "products public read active" on public.products;
create policy "products public read active" on public.products
  for select using ((archived_at is null and status = 'active') or public.is_signed_in());

drop policy if exists "product images public read" on public.product_images;
create policy "product images public read" on public.product_images
  for select using (
    public.is_signed_in() or (
      archived_at is null and exists (
        select 1 from public.products p
        where p.id = product_images.product_id and p.archived_at is null and p.status = 'active'
      )
    )
  );

drop policy if exists "reviews public read approved" on public.reviews;
create policy "reviews public read approved" on public.reviews
  for select using (
    public.is_signed_in() or (
      archived_at is null and approved = true and moderation_status = 'approved' and exists (
        select 1 from public.products p
        where p.id = reviews.product_id and p.archived_at is null and p.status = 'active'
      )
    )
  );

drop policy if exists "reviews public insert pending" on public.reviews;
create policy "reviews public insert pending" on public.reviews
  for insert to anon, authenticated
  with check (archived_at is null and approved = false and moderation_status = 'pending');

drop policy if exists "testimonials public read" on public.testimonials;
create policy "testimonials public read" on public.testimonials
  for select using (public.is_signed_in() or (archived_at is null and is_published = true));

drop policy if exists "events public read" on public.events;
create policy "events public read" on public.events
  for select using (public.is_signed_in() or (archived_at is null and is_published = true));

revoke delete on public.categories, public.products, public.product_images,
  public.reviews, public.testimonials, public.events from anon, authenticated;

commit;
