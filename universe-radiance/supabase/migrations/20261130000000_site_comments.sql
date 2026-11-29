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

create table if not exists public.site_comments (
  id uuid primary key default uuid_generate_v4(),
  name text not null check (length(name) between 1 and 100),
  comment_type text not null default 'comment' check (comment_type in ('comment','feedback','suggestion','question')),
  message text not null check (length(message) between 1 and 5000),
  status text not null default 'pending' check (status in ('pending','published','rejected','unpublished')),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.site_comment_details (
  comment_id uuid primary key references public.site_comments(id) on delete cascade,
  email text not null check (length(email) between 3 and 254),
  phone text check (phone is null or length(phone) <= 50),
  created_at timestamptz not null default now()
);

create index if not exists site_comments_status_idx on public.site_comments(status) where archived_at is null;
create index if not exists site_comments_archived_idx on public.site_comments(archived_at) where archived_at is not null;

alter table public.site_comments enable row level security;
alter table public.site_comment_details enable row level security;

drop policy if exists "site comments public read published" on public.site_comments;
create policy "site comments public read published" on public.site_comments for select using (
  public.is_signed_in() or (archived_at is null and status = 'published')
);

drop policy if exists "site comments public insert pending" on public.site_comments;
drop policy if exists "site comments admin all" on public.site_comments;
create policy "site comments admin all" on public.site_comments for all to authenticated
  using (public.is_signed_in()) with check (public.is_signed_in());

drop policy if exists "site comment details admin all" on public.site_comment_details;
create policy "site comment details admin all" on public.site_comment_details for all to authenticated
  using (public.is_signed_in()) with check (public.is_signed_in());

create or replace function public.submit_site_comment(
  p_name text,
  p_email text,
  p_phone text,
  p_comment_type text,
  p_message text
)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  new_comment_id uuid;
begin
  insert into public.site_comments (name, comment_type, message, status)
  values (p_name, p_comment_type, p_message, 'pending')
  returning id into new_comment_id;

  insert into public.site_comment_details (comment_id, email, phone)
  values (new_comment_id, p_email, nullif(p_phone, ''));

  return new_comment_id;
end;
$$;

revoke all on function public.submit_site_comment(text, text, text, text, text) from public;
grant execute on function public.submit_site_comment(text, text, text, text, text) to anon, authenticated;

revoke delete on public.site_comments, public.site_comment_details from anon, authenticated;

drop trigger if exists site_comments_touch on public.site_comments;
create trigger site_comments_touch before update on public.site_comments
  for each row execute function public.touch_updated_at();

commit;
