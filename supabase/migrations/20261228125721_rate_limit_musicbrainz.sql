create table public.musicbrainz_request_slots (
  provider text primary key check (provider = 'musicbrainz'),
  next_allowed_at timestamptz not null
);

alter table public.musicbrainz_request_slots enable row level security;
grant select, insert, update on public.musicbrainz_request_slots to service_role;

-- Reserve one shared slot across all serverless instances. The 1.1 second
-- spacing gives a small margin around MusicBrainz's one-request-per-second rule.
create function public.reserve_musicbrainz_request_slot()
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  slot_time timestamptz;
begin
  insert into public.musicbrainz_request_slots (provider, next_allowed_at)
  values ('musicbrainz', clock_timestamp() + interval '1100 milliseconds')
  on conflict (provider) do update
    set next_allowed_at = greatest(
      clock_timestamp(),
      musicbrainz_request_slots.next_allowed_at
    ) + interval '1100 milliseconds'
  returning next_allowed_at - interval '1100 milliseconds' into slot_time;

  return slot_time;
end;
$$;

revoke execute on function public.reserve_musicbrainz_request_slot()
  from public, anon, authenticated;
grant execute on function public.reserve_musicbrainz_request_slot()
  to service_role;
