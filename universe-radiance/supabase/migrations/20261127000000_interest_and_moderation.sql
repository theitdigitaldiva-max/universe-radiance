alter table public.inquiries
  add column if not exists product_id uuid references public.products(id) on delete set null,
  add column if not exists product_name text,
  add column if not exists size text,
  add column if not exists quantity int not null default 1 check (quantity between 1 and 99);

alter table public.reviews
  alter column rating drop not null,
  add column if not exists moderation_status text not null default 'pending',
  add column if not exists updated_at timestamptz not null default now();

update public.reviews
set moderation_status = case when approved then 'approved' else 'pending' end
where moderation_status = 'pending' and approved = true;

alter table public.reviews drop constraint if exists reviews_moderation_status_check;
alter table public.reviews
  add constraint reviews_moderation_status_check
  check (moderation_status in ('pending', 'approved', 'rejected', 'unpublished'));

create or replace function public.is_signed_in()
returns boolean language sql stable as
$$ select auth.role() = 'authenticated' and (
  lower(coalesce(auth.jwt() ->> 'email', '')) = 'theitdigitaldiva@gmail.com'
  or auth.jwt() -> 'app_metadata' ->> 'role' = 'admin'
) $$;

drop policy if exists "orders public insert" on public.orders;
drop policy if exists "order items public insert" on public.order_items;

drop policy if exists "reviews public read approved" on public.reviews;
create policy "reviews public read approved" on public.reviews
  for select using (
    (approved = true and moderation_status = 'approved') or public.is_signed_in()
  );

drop policy if exists "reviews public insert" on public.reviews;
create policy "reviews public insert pending" on public.reviews
  for insert to anon, authenticated
  with check (approved = false and moderation_status = 'pending');

drop policy if exists "inquiries public insert" on public.inquiries;
create policy "inquiries public insert" on public.inquiries
  for insert to anon, authenticated
  with check (status = 'new' and quantity between 1 and 99);

drop policy if exists "customization public insert" on public.customization_requests;
create policy "customization public insert" on public.customization_requests
  for insert to anon, authenticated
  with check (status = 'new');

drop policy if exists "images admin insert" on storage.objects;
create policy "images admin insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'images' and public.is_signed_in());

drop policy if exists "images admin update" on storage.objects;
create policy "images admin update" on storage.objects
  for update to authenticated
  using (bucket_id = 'images' and public.is_signed_in())
  with check (bucket_id = 'images' and public.is_signed_in());

drop policy if exists "images admin delete" on storage.objects;
create policy "images admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'images' and public.is_signed_in());

drop trigger if exists reviews_touch on public.reviews;
create trigger reviews_touch before update on public.reviews
  for each row execute function public.touch_updated_at();
