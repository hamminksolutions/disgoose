create table public.want_to_listen (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  album_id uuid not null references public.albums (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, album_id)
);

create index want_to_listen_user_created_at_idx
  on public.want_to_listen (user_id, created_at desc);

alter table public.want_to_listen enable row level security;
grant select, insert, delete on public.want_to_listen to service_role;

create function public.remove_want_to_listen_after_rating()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.want_to_listen
  where user_id = new.user_id and album_id = new.album_id;
  return new;
end;
$$;

revoke execute on function public.remove_want_to_listen_after_rating() from public, anon, authenticated;

create trigger ratings_remove_want_to_listen
after insert or update on public.ratings
for each row execute function public.remove_want_to_listen_after_rating();