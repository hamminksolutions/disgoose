-- Keep app data inaccessible to client roles even if table grants change later.
-- The application uses the server-only service_role client for app tables.
alter table public.albums enable row level security;
alter table public.users enable row level security;
alter table public.ratings enable row level security;
alter table public.friendships enable row level security;
alter table public.rate_limits enable row level security;

-- PostgreSQL grants EXECUTE on new functions to PUBLIC by default. This RPC
-- runs as its owner and writes to rate_limits, so keep it server-only.
revoke execute on function public.increment_rate_limit(text, integer)
  from public, anon, authenticated;
grant execute on function public.increment_rate_limit(text, integer)
  to service_role;

-- The avatar client accepts files up to 5 MiB, then stores a JPEG. Enforce
-- the same limits at Storage so bypassing client checks cannot widen uploads.
update storage.buckets
set file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg']::text[]
where id = 'avatars';

-- Replacements should be able to remove the previous object in the same
-- uid-prefixed namespace. This policy does not grant access to other users' files.
create policy "avatars_owner_delete"
  on storage.objects for delete
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- Cover-art lookups join ratings by album; the FK otherwise requires a scan
-- when an album row is changed or deleted.
create index if not exists ratings_album_id_idx on public.ratings (album_id);
